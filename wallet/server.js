/*
 * SharqPay — digital wallet prototype for Syria
 *
 * Zero-dependency Node.js server: run with `node server.js`.
 * Accounts are based on national ID + phone number (no bank account needed).
 *
 * DEMO MODE: OTP codes are returned in API responses and printed to the
 * console instead of being sent by SMS. In production you would integrate
 * an SMS gateway (e.g. Syriatel / MTN Syria) and a KYC provider.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

const CURRENCY = 'SYP';
const MAX_TX_AMOUNT = 50_000_000; // per-transaction cap (SYP)

// ---------------------------------------------------------------------------
// Tiny JSON persistence layer
// ---------------------------------------------------------------------------

let db = {
  users: [],          // {id, name, nationalIdMasked, nationalIdHash, phone, pinHash, salt, balance, verified, isMerchant, createdAt}
  pendingOtps: {},    // phone -> {otp, purpose, expiresAt, payload}
  sessions: {},       // token -> {userId, createdAt}
  transactions: [],   // {id, type, from, to, amount, note, createdAt}
  paymentRequests: {} // code -> {merchantId, amount, note, status, createdAt, paidBy}
};

function loadDb() {
  try {
    db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8')));
  } catch (e) { /* first run: keep defaults */ }
}

let saveTimer = null;
function saveDb() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  }, 50);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function hashPin(pin, salt) {
  return crypto.scryptSync(String(pin), salt, 32).toString('hex');
}

function hashNationalId(nid) {
  return crypto.createHash('sha256').update(String(nid)).digest('hex');
}

function maskNationalId(nid) {
  const s = String(nid);
  return s.length <= 4 ? '****' : '*'.repeat(s.length - 4) + s.slice(-4);
}

function normalizePhone(raw) {
  let p = String(raw || '').replace(/[\s\-()]/g, '');
  if (p.startsWith('00')) p = '+' + p.slice(2);
  if (p.startsWith('09')) p = '+963' + p.slice(1); // local Syrian mobile format
  if (/^9\d{8}$/.test(p)) p = '+963' + p;
  return p;
}

function isValidPhone(p) {
  return /^\+\d{10,15}$/.test(p);
}

function genOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function genToken() {
  return crypto.randomBytes(24).toString('hex');
}

function genPayCode() {
  // Short human-friendly code (no ambiguous chars) — typable on any phone.
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = Array.from({ length: 6 }, () => alphabet[crypto.randomInt(alphabet.length)]).join('');
  } while (db.paymentRequests[code]);
  return code;
}

function findUserByPhone(phone) {
  return db.users.find(u => u.phone === phone);
}

function publicUser(u) {
  return {
    id: u.id,
    name: u.name,
    phone: u.phone,
    nationalId: u.nationalIdMasked,
    balance: u.balance,
    currency: CURRENCY,
    isMerchant: !!u.isMerchant,
    createdAt: u.createdAt
  };
}

function addTransaction(tx) {
  tx.id = 'tx_' + crypto.randomBytes(8).toString('hex');
  tx.createdAt = new Date().toISOString();
  db.transactions.push(tx);
  return tx;
}

function txForUser(u) {
  return db.transactions
    .filter(t => t.from === u.id || t.to === u.id)
    .slice(-100)
    .reverse()
    .map(t => {
      const fromU = db.users.find(x => x.id === t.from);
      const toU = db.users.find(x => x.id === t.to);
      return {
        id: t.id,
        type: t.type,
        direction: t.to === u.id ? 'in' : 'out',
        amount: t.amount,
        note: t.note || '',
        counterparty: t.to === u.id
          ? (fromU ? fromU.name : 'System')
          : (toU ? toU.name : 'System'),
        createdAt: t.createdAt
      };
    });
}

function parseAmount(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n <= 0) return null;
  if (n > MAX_TX_AMOUNT) return null;
  return n;
}

// ---------------------------------------------------------------------------
// HTTP plumbing
// ---------------------------------------------------------------------------

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 100_000) { reject(new Error('body too large')); req.destroy(); }
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch (e) { reject(new Error('invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function authUser(req) {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const session = token && db.sessions[token];
  if (!session) return null;
  return db.users.find(u => u.id === session.userId) || null;
}

// ---------------------------------------------------------------------------
// API routes
// ---------------------------------------------------------------------------

const routes = {

  // Step 1 of registration: submit details, receive OTP on phone.
  'POST /api/register': async (req, res, body) => {
    const name = String(body.name || '').trim();
    const nationalId = String(body.nationalId || '').trim();
    const phone = normalizePhone(body.phone);
    const pin = String(body.pin || '');

    if (name.length < 3) return sendJson(res, 400, { error: 'invalid_name' });
    if (!/^\d{6,14}$/.test(nationalId)) return sendJson(res, 400, { error: 'invalid_national_id' });
    if (!isValidPhone(phone)) return sendJson(res, 400, { error: 'invalid_phone' });
    if (!/^\d{4,6}$/.test(pin)) return sendJson(res, 400, { error: 'invalid_pin' });
    if (findUserByPhone(phone)) return sendJson(res, 409, { error: 'phone_exists' });
    const nidHash = hashNationalId(nationalId);
    if (db.users.some(u => u.nationalIdHash === nidHash)) {
      return sendJson(res, 409, { error: 'national_id_exists' });
    }

    const otp = genOtp();
    db.pendingOtps[phone] = {
      otp,
      purpose: 'register',
      expiresAt: Date.now() + 5 * 60 * 1000,
      payload: { name, nationalId, pin, isMerchant: !!body.isMerchant }
    };
    saveDb();
    console.log(`[SMS to ${phone}] Your SharqPay verification code: ${otp}`);
    // demoOtp is exposed only because there is no SMS gateway in this prototype.
    sendJson(res, 200, { ok: true, phone, demoOtp: otp });
  },

  // Step 2 of registration: verify OTP, account is created.
  'POST /api/verify': async (req, res, body) => {
    const phone = normalizePhone(body.phone);
    const otp = String(body.otp || '');
    const pending = db.pendingOtps[phone];

    if (!pending || pending.purpose !== 'register') return sendJson(res, 400, { error: 'no_pending_registration' });
    if (Date.now() > pending.expiresAt) { delete db.pendingOtps[phone]; saveDb(); return sendJson(res, 400, { error: 'otp_expired' }); }
    if (pending.otp !== otp) return sendJson(res, 400, { error: 'wrong_otp' });

    const { name, nationalId, pin, isMerchant } = pending.payload;
    const salt = crypto.randomBytes(16).toString('hex');
    const user = {
      id: 'u_' + crypto.randomBytes(8).toString('hex'),
      name,
      nationalIdMasked: maskNationalId(nationalId),
      nationalIdHash: hashNationalId(nationalId),
      phone,
      salt,
      pinHash: hashPin(pin, salt),
      balance: 0,
      verified: true,
      isMerchant,
      failedLogins: 0,
      createdAt: new Date().toISOString()
    };
    db.users.push(user);
    delete db.pendingOtps[phone];

    const token = genToken();
    db.sessions[token] = { userId: user.id, createdAt: Date.now() };
    saveDb();
    sendJson(res, 200, { ok: true, token, user: publicUser(user) });
  },

  // Login with phone + PIN.
  'POST /api/login': async (req, res, body) => {
    const phone = normalizePhone(body.phone);
    const pin = String(body.pin || '');
    const user = findUserByPhone(phone);
    if (!user) return sendJson(res, 401, { error: 'invalid_credentials' });
    if (user.failedLogins >= 5) return sendJson(res, 423, { error: 'account_locked' });

    if (hashPin(pin, user.salt) !== user.pinHash) {
      user.failedLogins = (user.failedLogins || 0) + 1;
      saveDb();
      return sendJson(res, 401, { error: 'invalid_credentials' });
    }
    user.failedLogins = 0;
    const token = genToken();
    db.sessions[token] = { userId: user.id, createdAt: Date.now() };
    saveDb();
    sendJson(res, 200, { ok: true, token, user: publicUser(user) });
  },

  'POST /api/logout': async (req, res, body, user, token) => {
    if (token) delete db.sessions[token];
    saveDb();
    sendJson(res, 200, { ok: true });
  },

  'GET /api/me': async (req, res, body, user) => {
    if (!user) return sendJson(res, 401, { error: 'unauthorized' });
    sendJson(res, 200, { ok: true, user: publicUser(user) });
  },

  'GET /api/transactions': async (req, res, body, user) => {
    if (!user) return sendJson(res, 401, { error: 'unauthorized' });
    sendJson(res, 200, { ok: true, transactions: txForUser(user) });
  },

  // Cash-in at an agent (shop that accepts cash and credits the wallet).
  // In this demo any 4-digit agent code works.
  'POST /api/topup': async (req, res, body, user) => {
    if (!user) return sendJson(res, 401, { error: 'unauthorized' });
    const amount = parseAmount(body.amount);
    if (!amount) return sendJson(res, 400, { error: 'invalid_amount' });
    if (!/^\d{4}$/.test(String(body.agentCode || ''))) return sendJson(res, 400, { error: 'invalid_agent_code' });

    user.balance += amount;
    addTransaction({ type: 'topup', from: null, to: user.id, amount, note: 'Agent #' + body.agentCode });
    saveDb();
    sendJson(res, 200, { ok: true, balance: user.balance });
  },

  // Look up a recipient before sending, so the sender can confirm the name.
  'GET /api/resolve': async (req, res, body, user, token, query) => {
    if (!user) return sendJson(res, 401, { error: 'unauthorized' });
    const phone = normalizePhone(query.get('phone'));
    const target = findUserByPhone(phone);
    if (!target) return sendJson(res, 404, { error: 'user_not_found' });
    sendJson(res, 200, { ok: true, name: target.name, phone: target.phone });
  },

  // P2P transfer by phone number.
  'POST /api/send': async (req, res, body, user) => {
    if (!user) return sendJson(res, 401, { error: 'unauthorized' });
    const amount = parseAmount(body.amount);
    const toPhone = normalizePhone(body.toPhone);
    if (!amount) return sendJson(res, 400, { error: 'invalid_amount' });
    const target = findUserByPhone(toPhone);
    if (!target) return sendJson(res, 404, { error: 'user_not_found' });
    if (target.id === user.id) return sendJson(res, 400, { error: 'cannot_send_to_self' });
    if (user.balance < amount) return sendJson(res, 400, { error: 'insufficient_funds' });

    user.balance -= amount;
    target.balance += amount;
    const tx = addTransaction({ type: 'transfer', from: user.id, to: target.id, amount, note: String(body.note || '').slice(0, 140) });
    saveDb();
    sendJson(res, 200, { ok: true, balance: user.balance, txId: tx.id, recipient: target.name });
  },

  // A merchant (restaurant, online shop) creates a payment request and shows
  // the customer a short code. Works for in-person and online checkout alike.
  'POST /api/request': async (req, res, body, user) => {
    if (!user) return sendJson(res, 401, { error: 'unauthorized' });
    const amount = parseAmount(body.amount);
    if (!amount) return sendJson(res, 400, { error: 'invalid_amount' });

    const code = genPayCode();
    db.paymentRequests[code] = {
      merchantId: user.id,
      amount,
      note: String(body.note || '').slice(0, 140),
      status: 'pending',
      createdAt: new Date().toISOString(),
      expiresAt: Date.now() + 30 * 60 * 1000,
      paidBy: null
    };
    saveDb();
    sendJson(res, 200, { ok: true, code, amount });
  },

  // Customer looks up a code to see who they are paying and how much.
  'GET /api/request-info': async (req, res, body, user, token, query) => {
    if (!user) return sendJson(res, 401, { error: 'unauthorized' });
    const code = String(query.get('code') || '').toUpperCase().trim();
    const pr = db.paymentRequests[code];
    if (!pr) return sendJson(res, 404, { error: 'code_not_found' });
    if (pr.status !== 'pending' || Date.now() > pr.expiresAt) return sendJson(res, 410, { error: 'code_expired' });
    const merchant = db.users.find(u => u.id === pr.merchantId);
    sendJson(res, 200, { ok: true, code, amount: pr.amount, note: pr.note, merchant: merchant ? merchant.name : 'Unknown' });
  },

  // Customer confirms and pays the request.
  'POST /api/pay': async (req, res, body, user) => {
    if (!user) return sendJson(res, 401, { error: 'unauthorized' });
    const code = String(body.code || '').toUpperCase().trim();
    const pr = db.paymentRequests[code];
    if (!pr) return sendJson(res, 404, { error: 'code_not_found' });
    if (pr.status !== 'pending' || Date.now() > pr.expiresAt) return sendJson(res, 410, { error: 'code_expired' });
    const merchant = db.users.find(u => u.id === pr.merchantId);
    if (!merchant) return sendJson(res, 404, { error: 'merchant_not_found' });
    if (merchant.id === user.id) return sendJson(res, 400, { error: 'cannot_pay_self' });
    if (user.balance < pr.amount) return sendJson(res, 400, { error: 'insufficient_funds' });

    user.balance -= pr.amount;
    merchant.balance += pr.amount;
    pr.status = 'paid';
    pr.paidBy = user.id;
    const tx = addTransaction({ type: 'payment', from: user.id, to: merchant.id, amount: pr.amount, note: pr.note || ('Payment ' + code) });
    saveDb();
    sendJson(res, 200, { ok: true, balance: user.balance, txId: tx.id, merchant: merchant.name, amount: pr.amount });
  },

  // Merchant checks whether a code has been paid (poll from the merchant screen).
  'GET /api/request-status': async (req, res, body, user, token, query) => {
    if (!user) return sendJson(res, 401, { error: 'unauthorized' });
    const code = String(query.get('code') || '').toUpperCase().trim();
    const pr = db.paymentRequests[code];
    if (!pr || pr.merchantId !== user.id) return sendJson(res, 404, { error: 'code_not_found' });
    const payer = pr.paidBy && db.users.find(u => u.id === pr.paidBy);
    sendJson(res, 200, { ok: true, status: pr.status, paidBy: payer ? payer.name : null, balance: user.balance });
  }
};

// ---------------------------------------------------------------------------
// Static files + server
// ---------------------------------------------------------------------------

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json'
};

function serveStatic(req, res, pathname) {
  let rel = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.join(PUBLIC_DIR, path.normalize(rel));
  if (!filePath.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end(); }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const key = `${req.method} ${url.pathname}`;
  const handler = routes[key];

  if (handler) {
    try {
      const body = req.method === 'POST' ? await readBody(req) : {};
      const header = req.headers['authorization'] || '';
      const token = header.startsWith('Bearer ') ? header.slice(7) : null;
      const user = authUser(req);
      await handler(req, res, body, user, token, url.searchParams);
    } catch (e) {
      sendJson(res, 400, { error: 'bad_request', detail: e.message });
    }
    return;
  }
  if (url.pathname.startsWith('/api/')) return sendJson(res, 404, { error: 'not_found' });
  serveStatic(req, res, url.pathname);
});

loadDb();
server.listen(PORT, () => {
  console.log(`SharqPay wallet running at http://localhost:${PORT}`);
  console.log('Demo mode: OTP codes are printed here and returned by the API.');
});
