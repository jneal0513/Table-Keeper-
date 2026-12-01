// Sends game results (dice, checks, precision checks, combat log lines) to webhooks such as Discord.
// Webhook addresses are secrets, so they live in their own file and are only ever shown to the host window.
const https = require('https'), http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const EVT = ['dice', 'check', 'precision', 'combat'];
const sleep = ms => new Promise(r => setTimeout(r, ms));

function post(urlStr, obj, timeout = 8000) {
  return new Promise(resolve => {
    let u; try { u = new URL(urlStr); } catch (e) { return resolve({ error: 'That is not a valid address.' }); }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return resolve({ error: 'The address must start with https://' });
    const body = Buffer.from(JSON.stringify(obj)), lib = u.protocol === 'https:' ? https : http;
    const req = lib.request(u, { method: 'POST', timeout, headers: { 'content-type': 'application/json', 'content-length': body.length, 'user-agent': 'TableKeeper' } }, res => {
      let d = ''; res.on('data', c => { if (d.length < 2000) d += c; });
      res.on('end', () => resolve({ code: res.statusCode, body: d, retry: res.headers['retry-after'] }));
    });
    req.on('timeout', () => { req.destroy(); resolve({ error: 'The request timed out.' }); });
    req.on('error', e => resolve({ error: e.message }));
    req.end(body);
  });
}

const render = (tpl, f) => String(tpl)
  .replace(/\{(character|player|game|type|label|result|details|time)\}/g, (m, k) => f[k] == null ? '' : String(f[k]))
  .replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').replace(/\s+([:,.])/g, '$1').trim();

function fields(d, game) {
  const base = { game, time: new Date(d.t || Date.now()).toISOString(), character: d.char || '', player: d.who || '' };
  const sg = n => (n >= 0 ? '+' : '−') + Math.abs(n);
  if (d.kind === 'dice') return { ...base, evt: 'dice', type: 'Dice roll', label: d.label || '', result: d.total, details: `[${(d.rolls || []).join(', ')}]${d.mod ? ' ' + sg(d.mod) : ''}` };
  if (d.kind === 'check') return { ...base, evt: 'check', type: 'Check', label: d.label || '', result: d.total, details: `d20 (${d.d}) ${sg(+d.bonus || 0)}` };
  if (d.kind === 'precision') return { ...base, evt: 'precision', type: 'Precision check', label: 'Precision check', result: `${d.pct}% ${d.grade || ''}`.trim(), details: d.perfect ? 'auto success' : (d.bonus ? `suggested +${d.bonus}` : 'no bonus') };
  return null;
}

function build(h, f, raw) {
  const roll = f.evt !== 'combat';
  const tpl = h.template || (h.format === 'slack' ? (roll ? '*{character}* ({player}) · {label}: *{result}* {details}' : '{result}')
    : h.format === 'discord' ? (roll ? '**{character}** ({player}) · {label}: **{result}** {details}' : '⚔️ {result}')
    : (roll ? '{character} ({player}) {label}: {result} {details}' : '{result}'));
  const text = render(tpl, f);
  if (h.format === 'discord') return { username: 'Table Keeper', content: text.slice(0, 1900), allowed_mentions: { parse: [] } };
  if (h.format === 'slack') return { text: text.replace(/</g, '‹').replace(/>/g, '›').slice(0, 3000) };
  return { event: roll ? 'roll' : 'combat', type: f.type, game: f.game, character: f.character, player: f.player, label: f.label, result: f.result, details: f.details, timestamp: f.time, text, raw };
}

function createHooks({ file, gameName }) {
  let hooks = [];
  const status = {}, queues = {}, busy = {}, lastSeq = {};
  try { hooks = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {}
  const persist = () => { try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(hooks, null, 1)); } catch (e) { console.error('Could not save webhooks:', e.message); } };
  const norm = h => ({
    id: String(h.id || crypto.randomBytes(5).toString('hex')), name: String(h.name || 'Webhook').slice(0, 60), url: String(h.url || '').trim().slice(0, 600),
    format: ['discord', 'slack', 'json'].includes(h.format) ? h.format : 'discord', enabled: h.enabled !== false, template: String(h.template || '').slice(0, 400),
    events: Object.fromEntries(EVT.map(e => [e, !!(h.events && h.events[e])])),
  });
  const valid = h => /^https?:\/\//i.test(h.url);
  const hint = r => r.error || ('HTTP ' + r.code + (r.code === 404 || r.code === 401 || r.code === 403 ? ' (check the address)' : ''));

  async function pump(h) {
    if (busy[h.id]) return; busy[h.id] = true;
    try {
      while (queues[h.id] && queues[h.id].length) {
        const job = queues[h.id].shift(), r = await post(h.url, job.body);
        if (r.code === 429 && job.tries < 3) {
          let w = parseFloat(r.retry); if (!(w > 0)) w = 1; if (w > 100) w /= 1000;
          job.tries++; queues[h.id].unshift(job); await sleep(Math.min(w, 30) * 1000 + 100); continue;
        }
        const ok = r.code >= 200 && r.code < 300;
        status[h.id] = ok ? { ok: true, at: Date.now(), code: r.code } : { ok: false, at: Date.now(), error: hint(r) };
        await sleep(700);
      }
    } finally { busy[h.id] = false; }
  }
  function emit(f, raw) {
    for (const h of hooks) {
      if (!h.enabled || !valid(h) || !h.events[f.evt]) continue;
      const q = queues[h.id] || (queues[h.id] = []);
      if (q.length >= 50) q.shift();
      q.push({ body: build(h, f, raw), tries: 0 });
      pump(h);
    }
  }
  return {
    prime(lobbies) { for (const [id, l] of Object.entries(lobbies || {})) if (l && l.combat && typeof l.combat.seq === 'number') lastSeq[id] = l.combat.seq; },
    list: () => ({ hooks, status }),
    save(arr) { hooks = (Array.isArray(arr) ? arr : []).slice(0, 10).map(norm); persist(); return this.list(); },
    async test(id) {
      const h = hooks.find(x => x.id === id); if (!h) return { ok: false, error: 'Save the webhook first.' };
      if (!valid(h)) return { ok: false, error: 'The address must start with https://' };
      const f = fields({ kind: 'dice', char: 'Test Hero', who: 'You', label: '2d20+3', total: 27, rolls: [14, 10], mod: 3, t: Date.now() }, 'Test game');
      const r = await post(h.url, build(h, f, { test: true })), ok = r.code >= 200 && r.code < 300;
      status[h.id] = ok ? { ok: true, at: Date.now(), code: r.code } : { ok: false, at: Date.now(), error: hint(r) };
      return { ok, error: ok ? '' : hint(r), ...this.list() };
    },
    emitRoll(d) { const f = fields(d, gameName(d.lobby) || ''); if (f) emit(f, { kind: d.kind, label: d.label, total: d.total, rolls: d.rolls, pct: d.pct, grade: d.grade }); },
    emitLobby(id, doc) {
      const c = doc && doc.combat; if (!c || typeof c.seq !== 'number') return;
      const prev = lastSeq[id] === undefined ? 0 : lastSeq[id]; lastSeq[id] = c.seq;
      if (c.seq <= prev) return;
      const n = Math.min(c.seq - prev, (c.log || []).length);
      for (const line of (c.log || []).slice(-n)) emit({ evt: 'combat', type: 'Combat', label: '', result: line, details: '', character: '', player: '', game: doc.name || '', time: new Date().toISOString() }, { line });
    },
  };
}
module.exports = { createHooks, post, build, render, fields };
