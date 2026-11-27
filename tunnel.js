// One-click internet access: runs Cloudflare's free "quick tunnel" helper (cloudflared).
// It makes only outbound connections, so no router setup or firewall rules are needed.
const https = require('https'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const DL_URL = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe';

function createTunnel({ dir, getPort }) {
  const st = { state: 'off', url: '', msg: '', pct: 0 };
  let proc = null;
  const exe = path.join(dir, process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared');

  function download(url, dest, hops = 0) {
    return new Promise((resolve, reject) => {
      https.get(url, { headers: { 'user-agent': 'TableKeeper' } }, r => {
        if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location) {
          r.resume();
          if (hops > 6) return reject(new Error('Too many redirects while downloading.'));
          return download(new URL(r.headers.location, url).toString(), dest, hops + 1).then(resolve, reject);
        }
        if (r.statusCode !== 200) { r.resume(); return reject(new Error('Download failed (HTTP ' + r.statusCode + ').')); }
        const total = +r.headers['content-length'] || 0; let got = 0;
        const tmp = dest + '.part', f = fs.createWriteStream(tmp);
        r.on('data', d => { got += d.length; if (total) st.pct = Math.round(got * 100 / total); });
        r.on('error', reject); f.on('error', reject);
        r.pipe(f);
        f.on('finish', () => f.close(() => { try { fs.renameSync(tmp, dest); resolve(); } catch (e) { reject(e); } }));
      }).on('error', reject);
    });
  }

  async function start() {
    if (['downloading', 'starting', 'on'].includes(st.state)) return;
    Object.assign(st, { url: '', msg: '', pct: 0 });
    try {
      if (!fs.existsSync(exe)) {
        if (process.platform !== 'win32') throw new Error('Put the cloudflared program in ' + dir + ' to enable online play.');
        st.state = 'downloading';
        fs.mkdirSync(dir, { recursive: true });
        await download(DL_URL, exe);
      }
      st.state = 'starting';
      const p = proc = spawn(exe, ['tunnel', '--no-autoupdate', '--protocol', 'http2', '--url', 'http://127.0.0.1:' + getPort()], { windowsHide: true });
      const onData = b => {
        const m = /https:\/\/([a-z0-9-]+)\.trycloudflare\.com/.exec(String(b));
        if (m && m[1] !== 'api' && st.state === 'starting') { st.url = m[0]; st.state = 'on'; }
      };
      p.stdout.on('data', onData); p.stderr.on('data', onData);
      p.on('error', e => { if (proc === p) { st.state = 'error'; st.msg = e.message; proc = null; } });
      p.on('exit', () => {
        if (proc !== p) return;
        proc = null;
        if (st.state !== 'off') { st.msg = st.url ? 'The online link stopped working.' : 'Could not connect to the internet helper.'; st.state = 'error'; st.url = ''; }
      });
      setTimeout(() => { if (proc === p && st.state === 'starting') { st.state = 'error'; st.msg = 'Timed out connecting. Check your internet connection.'; p.kill(); } }, 45000).unref();
    } catch (e) { st.state = 'error'; st.msg = e.message; }
  }
  function stop() {
    const p = proc; proc = null; st.state = 'off'; st.url = ''; st.msg = '';
    if (p) { try { p.kill(); } catch (e) {} }
  }
  return { start, stop, status: () => ({ ...st }) };
}
module.exports = { createTunnel };
