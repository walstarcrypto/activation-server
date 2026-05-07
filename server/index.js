/**
 * SNSYSTEM PRO — Activation Server
 * Simple Express + JSON store. Render-ready (uses process.env.PORT).
 */
const express = require('express');
const fs      = require('fs');
const path    = require('path');
const cors    = require('cors');

const app  = express();
const PORT = process.env.PORT || 3000;

// In Render's filesystem, /tmp/ persists per-instance only.
// Use /var/data if you mount a Render disk; default to ./users.json otherwise.
const DATA_DIR = process.env.DATA_DIR || __dirname;
const FILE     = path.join(DATA_DIR, 'users.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
const norm = (p) => String(p || '').replace(/[^0-9+]/g, '').trim();

function read() {
  try {
    if (!fs.existsSync(FILE)) return [];
    return JSON.parse(fs.readFileSync(FILE, 'utf8') || '[]');
  } catch { return []; }
}
function write(users) {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch {}
  fs.writeFileSync(FILE, JSON.stringify(users, null, 2), 'utf8');
}

// ─────────────────────────────────────────────────────────────
// Endpoints
// ─────────────────────────────────────────────────────────────
app.post('/check-user', (req, res) => {
  const phone = norm(req.body && req.body.phone);
  if (!phone) return res.status(400).json({ active: false, error: 'phone_required' });
  const u = read().find(x => x.phone === phone);
  res.json({ active: !!(u && u.active === true) });
});

app.post('/add-user', (req, res) => {
  const phone = norm(req.body && req.body.phone);
  if (!phone) return res.status(400).json({ ok: false, error: 'phone_required' });
  const users = read();
  const idx = users.findIndex(x => x.phone === phone);
  const now = new Date().toISOString();
  if (idx >= 0) { users[idx].active = true; users[idx].updatedAt = now; }
  else users.push({ phone, active: true, createdAt: now, updatedAt: now });
  write(users);
  res.json({ ok: true });
});

app.post('/deactivate-user', (req, res) => {
  const phone = norm(req.body && req.body.phone);
  if (!phone) return res.status(400).json({ ok: false, error: 'phone_required' });
  const users = read();
  const u = users.find(x => x.phone === phone);
  if (!u) return res.status(404).json({ ok: false, error: 'not_found' });
  u.active = false;
  u.updatedAt = new Date().toISOString();
  write(users);
  res.json({ ok: true });
});

app.get('/users', (_req, res) => res.json(read()));

app.get('/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.get('/',       (_req, res) => res.redirect('/dashboard.html'));

app.listen(PORT, () => console.log(`Activation server listening on :${PORT}`));
