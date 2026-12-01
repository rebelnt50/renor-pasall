'use strict';
// Renor Pasal: server tanpa dependensi. Jalankan: node server.js
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');

const PORT = process.env.PORT || 3000;
// GANTI dengan Gmail Anda. Akun yang mendaftar dengan email ini otomatis menjadi Owner.
const OWNER_EMAIL = (process.env.OWNER_EMAIL || 'emailanda@gmail.com').toLowerCase();

const DATA = path.join(__dirname, 'data.json'), USERS = path.join(__dirname, 'users.json');
const rd = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const wr = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 2));
let db = rd(DATA, { d: [], h: null }), users = rd(USERS, []);
const sess = new Map();

const cs = s => String(s == null ? '' : s).replace(/[<>]/g, '').slice(0, 300);
const hash = (p, s) => crypto.scryptSync(String(p), s, 32).toString('hex');
const json = (res, code, o, h = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', ...h }); res.end(JSON.stringify(o)); };
const body = req => new Promise(r => {
  let s = ''; req.on('data', c => { s += c; if (s.length > 2e6) req.destroy(); });
  req.on('end', () => { try { r(JSON.parse(s || '{}')); } catch (e) { r({}); } });
});
const me = req => {
  const m = /(?:^|; )sid=([a-f0-9]+)/.exec(req.headers.cookie || ''), e = m && sess.get(m[1]);
  const u = e && users.find(x => x.email === e);
  if (u && u.email === OWNER_EMAIL) u.role = 'owner';
  return u || null;
};
const rank = u => (u ? { tamu: 0, admin: 1, owner: 2 }[u.role] : -1);
const startSession = (res, email) => {
  const t = crypto.randomBytes(24).toString('hex'); sess.set(t, email);
  json(res, 200, { ok: true }, { 'Set-Cookie': `sid=${t}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000` });
};
const cleanD = d => !Array.isArray(d) || d.length > 200 ? null : d.map(c => [
  cs(c[0]), cs(c[1]),
  (Array.isArray(c[2]) ? c[2] : []).slice(0, 500).map(x => [cs(x[0]), cs(x[1]), x[2] === 'F' ? 'F' : 'M', typeof x[3] === 'number' ? x[3] : cs(x[3]), x[4] ? cs(x[4]) : 0]),
  c[3] ? cs(c[3]) : 0
]);

http.createServer(async (req, res) => {
  const p = new URL(req.url, 'http://x').pathname, m = req.method, user = me(req);
  try {
    if (p === '/api/state' && m === 'GET')
      return json(res, 200, { d: db.d, h: db.h, me: user && { email: user.email, role: user.role } });

    if (p === '/api/register' && m === 'POST') {
      const b = await body(req), email = cs(b.email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || String(b.password || '').length < 6)
        return json(res, 400, { error: 'Email atau kata sandi (min. 6 karakter) tidak valid' });
      if (users.find(x => x.email === email)) return json(res, 400, { error: 'Email sudah terdaftar' });
      const salt = crypto.randomBytes(16).toString('hex');
      users.push({ email, salt, hash: hash(b.password, salt), role: email === OWNER_EMAIL ? 'owner' : 'tamu', t: Date.now() });
      wr(USERS, users); return startSession(res, email);
    }
    if (p === '/api/login' && m === 'POST') {
      const b = await body(req), email = cs(b.email).trim().toLowerCase(), u = users.find(x => x.email === email);
      if (!u || !crypto.timingSafeEqual(Buffer.from(hash(b.password, u.salt)), Buffer.from(u.hash)))
        return json(res, 401, { error: 'Email atau kata sandi salah' });
      return startSession(res, email);
    }
    if (p === '/api/logout' && m === 'POST') {
      const k = /(?:^|; )sid=([a-f0-9]+)/.exec(req.headers.cookie || ''); if (k) sess.delete(k[1]);
      return json(res, 200, { ok: true }, { 'Set-Cookie': 'sid=; Path=/; Max-Age=0' });
    }

    if (p === '/api/data' && m === 'PUT') {
      if (rank(user) < 1) return json(res, 403, { error: 'Hanya owner dan admin yang bisa mengubah pasal' });
      const d = cleanD((await body(req)).d);
      if (!d) return json(res, 400, { error: 'Data tidak valid' });
      if (user.role !== 'owner' && d.length < db.d.length) return json(res, 403, { error: 'Hanya owner yang bisa menghapus pasal' });
      db.d = d; wr(DATA, db); return json(res, 200, { ok: true });
    }
    if (p === '/api/head' && m === 'PUT') {
      if (rank(user) < 2) return json(res, 403, { error: 'Hanya owner yang bisa mengubah judul' });
      const h = (await body(req)).h;
      if (!Array.isArray(h)) return json(res, 400, { error: 'Data tidak valid' });
      db.h = h.slice(0, 5).map(cs); wr(DATA, db); return json(res, 200, { ok: true });
    }

    if (p === '/api/users') {
      if (m === 'GET') {
        if (rank(user) < 1) return json(res, 403, { error: 'Tidak diizinkan' });
        return json(res, 200, users.map(u => ({ email: u.email, role: u.email === OWNER_EMAIL ? 'owner' : u.role, t: u.t })).sort((a, b) => b.t - a.t));
      }
      if (rank(user) < 2) return json(res, 403, { error: 'Hanya owner yang bisa mengelola pengguna' });
      const b = await body(req), t = users.find(x => x.email === String(b.email).toLowerCase());
      if (!t || t.email === OWNER_EMAIL) return json(res, 400, { error: 'Pengguna tidak ditemukan' });
      if (m === 'PUT') {
        if (!['admin', 'tamu'].includes(b.role)) return json(res, 400, { error: 'Peran tidak valid' });
        t.role = b.role;
      } else if (m === 'DELETE') {
        users = users.filter(x => x !== t);
        for (const [k, v] of sess) if (v === t.email) sess.delete(k);
      } else return json(res, 405, { error: 'Metode tidak didukung' });
      wr(USERS, users); return json(res, 200, { ok: true });
    }

    if (m === 'GET' && (p === '/' || p === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      return res.end(fs.readFileSync(path.join(__dirname, 'public', 'index.html')));
    }
    json(res, 404, { error: 'Tidak ditemukan' });
  } catch (e) { console.error(e); json(res, 500, { error: 'Kesalahan server' }); }
}).listen(PORT, () => console.log(`Renor Pasal berjalan di http://localhost:${PORT}  (Owner: ${OWNER_EMAIL})`));
