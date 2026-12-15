// Table Keeper local server: stores game data and syncs the host and players in real time.
// Uses only Node built-ins. Players connect from a browser; the host uses the app window.
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { createTunnel } = require('./tunnel');
const { createHooks } = require('./webhooks');

const HOST_WRITE = new Set(['chars', 'lobbies', 'presets', 'enemies', 'tracks', 'audio', 'shops', 'loot', 'scenes', 'items']); // only the host window may write these
const HOST_READ = new Set(['presets']);                       // only the host window may read these

function startServer({ htmlPath, dataFile, dataDir, port }) {
  return new Promise((resolve, reject) => {
    let store = {};
    try { store = JSON.parse(fs.readFileSync(dataFile, 'utf8')); } catch (e) {}
    let timer = null;
    const persist = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          fs.mkdirSync(path.dirname(dataFile), { recursive: true });
          fs.writeFileSync(dataFile + '.tmp', JSON.stringify(store));
          fs.renameSync(dataFile + '.tmp', dataFile);
        } catch (e) { console.error('Could not save data:', e.message); }
      }, 300);
    };
    const hostKey = crypto.randomBytes(16).toString('hex');
    // Music chunks are large, so each one is stored as its own file instead of in the main data file.
    const audioDir = path.join(dataDir || path.dirname(dataFile), 'audio');
    const audioOk = id => /^[A-Za-z0-9_-]{1,80}$/.test(id || '');
    const audioFile = id => path.join(audioDir, id + '.json');
    const clients = new Map(); // cid -> { subs: Map(sid -> sub), queue: [], n, ack, waiter, wt, seen }
    const html = () => fs.readFileSync(htmlPath);
    const coll = n => store[n] || (store[n] = {});
    const matches = (d, where) => (where || []).every(w => w[1] === '==' ? d[w[0]] === w[2] : true);

    const snapshot = (sid, s) => {
      if (s.id) { const d = (store[s.coll] || {})[s.id]; return { sub: sid, id: s.id, exists: !!d, data: d }; }
      const docs = Object.entries(store[s.coll] || {}).filter(([, d]) => matches(d, s.where)).map(([id, data]) => ({ id, data }));
      return { sub: sid, docs };
    };
    // Players hold one long request open; updates are sent the moment something changes.
    const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
    const reply = (c, msgs) => { const w = c.waiter; if (!w) return; c.waiter = null; clearTimeout(c.wt); send(w, 200, { msgs }); };
    const push = (c, msg) => {
      c.queue = c.queue.filter(m => m.sub !== msg.sub); // snapshots hold full state, so only the newest per subscription matters
      msg.n = ++c.n; c.queue.push(msg);
      if (c.waiter) reply(c, c.queue.filter(m => m.n > c.ack));
    };
    const notify = name => {
      for (const c of clients.values()) for (const [sid, s] of c.subs) if (s.coll === name) push(c, snapshot(sid, s));
    };
    const getClient = cid => {
      let c = clients.get(cid);
      if (!c) { c = { subs: new Map(), queue: [], n: 0, ack: 0, waiter: null, wt: null, seen: 0 }; clients.set(cid, c); }
      c.seen = Date.now();
      return c;
    };
    setInterval(() => { for (const [cid, c] of clients) if (!c.waiter && Date.now() - c.seen > 120000) clients.delete(cid); }, 20000).unref();

    const lanUrls = p => {
      const out = [];
      for (const list of Object.values(os.networkInterfaces()))
        for (const i of list || []) if (i.family === 'IPv4' && !i.internal) out.push('http://' + i.address + ':' + p);
      return out;
    };

    const handle = (req, res) => {
      const url = new URL(req.url, 'http://x');
      if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
        return res.end(html());
      }
      if (req.method === 'GET' && url.pathname === '/info') return send(res, 200, { urls: lanUrls(server.address().port) });
      if (req.method === 'GET' && url.pathname === '/poll') {
        const cid = url.searchParams.get('cid') || '', known = clients.has(cid), c = getClient(cid);
        if (!known) return send(res, 200, { reset: true, msgs: [] }); // server restarted: the page re-subscribes
        c.ack = +url.searchParams.get('seq') || 0;
        c.queue = c.queue.filter(m => m.n > c.ack);
        if (c.waiter) reply(c, []);
        if (c.queue.length) return send(res, 200, { msgs: c.queue });
        c.waiter = res; c.wt = setTimeout(() => reply(c, []), 25000);
        req.on('close', () => { if (c.waiter === res) { c.waiter = null; clearTimeout(c.wt); } });
        return;
      }
      if (req.method === 'POST' && url.pathname === '/webhooks') {
        let body = '';
        req.on('data', d => { body += d; if (body.length > 1e5) req.destroy(); });
        req.on('end', async () => {
          let b = {}; try { b = JSON.parse(body); } catch (e) {}
          if (b.k !== hostKey) return send(res, 403, { error: 'only the host can do that' });
          if (b.action === 'save') return send(res, 200, hooks.save(b.hooks));
          if (b.action === 'test') return send(res, 200, await hooks.test(String(b.id || '')));
          send(res, 200, hooks.list());
        });
        return;
      }
      if (req.method === 'POST' && url.pathname === '/tunnel') {
        let body = '';
        req.on('data', d => { body += d; if (body.length > 1e4) req.destroy(); });
        req.on('end', () => {
          let b = {}; try { b = JSON.parse(body); } catch (e) {}
          if (b.k !== hostKey) return send(res, 403, { error: 'only the host can do that' });
          if (b.action === 'start') tunnel.start(); else if (b.action === 'stop') tunnel.stop();
          send(res, 200, tunnel.status());
        });
        return;
      }
      if (req.method === 'POST' && url.pathname === '/api') {
        let body = '';
        req.on('data', d => { body += d; if (body.length > 2e6) req.destroy(); });
        req.on('end', () => {
          let b; try { b = JSON.parse(body); } catch (e) { return send(res, 400, { error: 'bad request' }); }
          const isHost = b.k === hostKey, c = getClient(String(b.cid || ''));
          const name = String(b.coll || ''), id = b.id == null ? null : String(b.id);
          const op = b.op;
          const writing = ['set', 'update', 'delete', 'add'].includes(op);
          if ((writing && HOST_WRITE.has(name) && !isHost) || (['get', 'sub'].includes(op) && HOST_READ.has(name) && !isHost))
            return send(res, 403, { error: 'only the host can do that' });
          if (name === 'audio' && ['get', 'set', 'delete'].includes(op)) {
            if (!audioOk(id)) return send(res, 400, { error: 'bad id' });
            if (op === 'get') { try { return send(res, 200, { id, exists: true, data: JSON.parse(fs.readFileSync(audioFile(id), 'utf8')) }); } catch (e) { return send(res, 200, { id, exists: false }); } }
            if (op === 'set') { try { fs.mkdirSync(audioDir, { recursive: true }); fs.writeFileSync(audioFile(id), JSON.stringify(b.data || {})); } catch (e) { return send(res, 500, { error: 'could not save' }); } return send(res, 200, { ok: true }); }
            try { fs.unlinkSync(audioFile(id)); } catch (e) {} return send(res, 200, { ok: true });
          }
          if (op === 'get') { const d = (store[name] || {})[id]; return send(res, 200, { id, exists: !!d, data: d }); }
          if (op === 'set' || op === 'update' || op === 'add' || op === 'delete') {
            const col = coll(name);
            if (op === 'add') { const nid = crypto.randomBytes(8).toString('hex'); col[nid] = JSON.parse(JSON.stringify(b.data || {})); persist(); notify(name); if (name === 'rolls') hooks.emitRoll(col[nid]); return send(res, 200, { id: nid }); }
            if (!id) return send(res, 400, { error: 'missing id' });
            if (op === 'set') col[id] = JSON.parse(JSON.stringify(b.data || {}));
            else if (op === 'update') { if (!col[id]) return send(res, 404, { error: 'not found' }); Object.assign(col[id], JSON.parse(JSON.stringify(b.data || {}))); }
            else delete col[id];
            persist(); notify(name); if (name === 'lobbies' && op !== 'delete') hooks.emitLobby(id, col[id]); return send(res, 200, { ok: true });
          }
          if (op === 'sub') {
            const s = { coll: name, id, where: b.where || [] };
            c.subs.set(b.sub, s); push(c, snapshot(b.sub, s)); return send(res, 200, { ok: true });
          }
          if (op === 'unsub') { c.subs.delete(b.sub); return send(res, 200, { ok: true }); }
          send(res, 400, { error: 'unknown operation' });
        });
        return;
      }
      res.writeHead(404); res.end('Not found');
    };

    const tunnel = createTunnel({ dir: dataDir || path.dirname(dataFile), getPort: () => server.address().port });
    const hooks = createHooks({ file: path.join(dataDir || path.dirname(dataFile), 'webhooks.json'), gameName: c => ((store.lobbies || {})[c] || {}).name || '' });
    hooks.prime(store.lobbies); // old combat history is not re-sent after a restart
    const server = http.createServer(handle);
    let tries = 0, p = port;
    server.on('error', e => {
      if (e.code === 'EADDRINUSE' && tries++ < 10) { p++; server.listen(p, '0.0.0.0'); } else reject(e);
    });
    server.on('listening', () => resolve({ port: server.address().port, hostKey, server, tunnel }));
    server.listen(p, '0.0.0.0');
  });
}
module.exports = { startServer };
