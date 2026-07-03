/* SharqPay frontend — plain JS, no build step. */

// ---------------------------------------------------------------------------
// i18n (English / Arabic with RTL)
// ---------------------------------------------------------------------------

const I18N = {
  en: {
    tagline: 'Your wallet. Your ID. Your phone. No bank needed.',
    login: 'Log in', register: 'Create account', continue: 'Continue', verify: 'Verify',
    phone: 'Phone number', pin: 'PIN', fullName: 'Full name', fullNamePh: 'Your name as on your ID',
    nationalId: 'National ID number', choosePin: 'Choose a PIN (4–6 digits)',
    merchantAccount: 'This is a business account (shop / restaurant)',
    otpLabel: 'SMS verification code',
    otpSent: (phone, otp) => `We sent a code to ${phone}. (Demo: your code is ${otp})`,
    balance: 'Balance', merchantBadge: 'Business account',
    sendMoney: 'Send money', payCode: 'Pay with code', topup: 'Cash in', requestPayment: 'Request payment',
    recentActivity: 'Recent activity', noTx: 'No transactions yet.',
    recipientPhone: 'Recipient phone number', amountSyp: 'Amount (SYP)', amount: 'Amount',
    noteOpt: 'Note (optional)', notePh: 'e.g. for the family', note: 'Note', send: 'Send',
    sendingTo: name => `Sending to: ${name}`,
    sentOk: (amt, name) => `✓ Sent ${fmt(amt)} SYP to ${name}`,
    payHint: 'Ask the restaurant or shop for their 6-character payment code.',
    paymentCode: 'Payment code', lookUp: 'Look up', payTo: 'Pay to', confirmPay: 'Confirm & pay',
    paidOk: (amt, name) => `✓ Paid ${fmt(amt)} SYP to ${name}`,
    topupHint: 'Hand cash to any SharqPay agent (local shop). The agent enters their code and the money appears in your wallet. In this demo, any 4-digit agent code works.',
    agentCode: 'Agent code', topupOk: amt => `✓ Added ${fmt(amt)} SYP to your wallet`,
    requestHint: "Create a payment code and show it to your customer — at the table, at the counter, or on your website's checkout page.",
    createCode: 'Create code', reqNotePh: 'e.g. Table 4 — dinner',
    showCode: 'Show this code to the customer', waitingPayment: 'Waiting for payment…',
    paidBy: name => `✓ Paid by ${name}`,
    errors: {
      invalid_name: 'Please enter your full name.',
      invalid_national_id: 'National ID must be 6–14 digits.',
      invalid_phone: 'Invalid phone number. Use 09XXXXXXXX or +963…',
      invalid_pin: 'PIN must be 4–6 digits.',
      phone_exists: 'An account with this phone number already exists.',
      national_id_exists: 'An account with this national ID already exists.',
      wrong_otp: 'Wrong code, try again.',
      otp_expired: 'Code expired. Please register again.',
      no_pending_registration: 'No pending registration for this number.',
      invalid_credentials: 'Wrong phone number or PIN.',
      account_locked: 'Account locked after too many attempts.',
      invalid_amount: 'Please enter a valid amount.',
      invalid_agent_code: 'Agent code must be 4 digits.',
      user_not_found: 'No wallet found for this phone number.',
      cannot_send_to_self: 'You cannot send money to yourself.',
      cannot_pay_self: 'You cannot pay your own request.',
      insufficient_funds: 'Not enough balance.',
      code_not_found: 'Code not found. Check it and try again.',
      code_expired: 'This code has expired or was already paid.',
      merchant_not_found: 'Merchant not found.',
      network: 'Connection problem. Try again.'
    }
  },
  ar: {
    tagline: 'محفظتك. هويتك. رقم هاتفك. بدون حساب بنكي.',
    login: 'تسجيل الدخول', register: 'إنشاء حساب', continue: 'متابعة', verify: 'تأكيد',
    phone: 'رقم الهاتف', pin: 'الرمز السري', fullName: 'الاسم الكامل', fullNamePh: 'اسمك كما في الهوية',
    nationalId: 'الرقم الوطني', choosePin: 'اختر رمزاً سرياً (4–6 أرقام)',
    merchantAccount: 'حساب تجاري (محل / مطعم)',
    otpLabel: 'رمز التحقق (SMS)',
    otpSent: (phone, otp) => `أرسلنا رمزاً إلى ${phone}. (تجريبي: الرمز هو ${otp})`,
    balance: 'الرصيد', merchantBadge: 'حساب تجاري',
    sendMoney: 'إرسال أموال', payCode: 'الدفع برمز', topup: 'إيداع نقدي', requestPayment: 'طلب دفعة',
    recentActivity: 'آخر العمليات', noTx: 'لا توجد عمليات بعد.',
    recipientPhone: 'رقم هاتف المستلم', amountSyp: 'المبلغ (ل.س)', amount: 'المبلغ',
    noteOpt: 'ملاحظة (اختياري)', notePh: 'مثال: للعائلة', note: 'ملاحظة', send: 'إرسال',
    sendingTo: name => `الإرسال إلى: ${name}`,
    sentOk: (amt, name) => `✓ تم إرسال ${fmt(amt)} ل.س إلى ${name}`,
    payHint: 'اطلب من المطعم أو المحل رمز الدفع المكوّن من 6 خانات.',
    paymentCode: 'رمز الدفع', lookUp: 'بحث', payTo: 'الدفع إلى', confirmPay: 'تأكيد الدفع',
    paidOk: (amt, name) => `✓ تم دفع ${fmt(amt)} ل.س إلى ${name}`,
    topupHint: 'سلّم النقود لأي وكيل شرق‌پاي (محل قريب). يُدخل الوكيل رمزه ويظهر المبلغ في محفظتك. في هذه النسخة التجريبية أي رمز وكيل من 4 أرقام يعمل.',
    agentCode: 'رمز الوكيل', topupOk: amt => `✓ أُضيف ${fmt(amt)} ل.س إلى محفظتك`,
    requestHint: 'أنشئ رمز دفع واعرضه على زبونك — على الطاولة، عند الكاشير، أو في صفحة الدفع بموقعك.',
    createCode: 'إنشاء رمز', reqNotePh: 'مثال: طاولة 4 — عشاء',
    showCode: 'اعرض هذا الرمز على الزبون', waitingPayment: 'بانتظار الدفع…',
    paidBy: name => `✓ تم الدفع من ${name}`,
    errors: {
      invalid_name: 'يرجى إدخال الاسم الكامل.',
      invalid_national_id: 'الرقم الوطني يجب أن يكون 6–14 رقماً.',
      invalid_phone: 'رقم هاتف غير صالح. استخدم 09XXXXXXXX أو ‎+963…',
      invalid_pin: 'الرمز السري يجب أن يكون 4–6 أرقام.',
      phone_exists: 'يوجد حساب بهذا الرقم مسبقاً.',
      national_id_exists: 'يوجد حساب بهذا الرقم الوطني مسبقاً.',
      wrong_otp: 'رمز خاطئ، حاول مجدداً.',
      otp_expired: 'انتهت صلاحية الرمز. سجّل من جديد.',
      no_pending_registration: 'لا يوجد تسجيل معلّق لهذا الرقم.',
      invalid_credentials: 'رقم الهاتف أو الرمز السري خاطئ.',
      account_locked: 'الحساب مقفل بعد محاولات كثيرة.',
      invalid_amount: 'يرجى إدخال مبلغ صحيح.',
      invalid_agent_code: 'رمز الوكيل يجب أن يكون 4 أرقام.',
      user_not_found: 'لا توجد محفظة بهذا الرقم.',
      cannot_send_to_self: 'لا يمكنك إرسال أموال لنفسك.',
      cannot_pay_self: 'لا يمكنك دفع طلبك الخاص.',
      insufficient_funds: 'الرصيد غير كافٍ.',
      code_not_found: 'الرمز غير موجود. تحقق منه وحاول مجدداً.',
      code_expired: 'انتهت صلاحية هذا الرمز أو تم دفعه.',
      merchant_not_found: 'التاجر غير موجود.',
      network: 'مشكلة في الاتصال. حاول مجدداً.'
    }
  }
};

let lang = localStorage.getItem('lang') || 'ar';

function t(key) {
  return I18N[lang][key] ?? I18N.en[key] ?? key;
}

function tErr(code) {
  return I18N[lang].errors[code] || I18N.en.errors[code] || code;
}

function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const v = t(el.dataset.i18n);
    if (typeof v === 'string') el.textContent = v;
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    const v = t(el.dataset.i18nPh);
    if (typeof v === 'string') el.placeholder = v;
  });
}

function toggleLang() {
  lang = lang === 'ar' ? 'en' : 'ar';
  localStorage.setItem('lang', lang);
  applyLang();
}

function fmt(n) {
  return Number(n).toLocaleString(lang === 'ar' ? 'ar-SY' : 'en-US');
}

// ---------------------------------------------------------------------------
// API helper + state
// ---------------------------------------------------------------------------

let token = localStorage.getItem('token') || null;
let me = null;
let pollTimer = null;

async function api(method, url, body) {
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch (e) {
    throw new Error('network');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'network');
  return data;
}

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------

const SCREENS = ['auth', 'home', 'send', 'pay', 'topup', 'request'];

function goto(name) {
  clearInterval(pollTimer);
  SCREENS.forEach(s => document.getElementById('screen-' + s).classList.toggle('hidden', s !== name));
  // reset transient state on each screen entry
  ['send-error', 'send-success', 'pay-error', 'pay-success', 'topup-error', 'topup-success', 'req-error']
    .forEach(id => document.getElementById(id).classList.add('hidden'));
  document.getElementById('pay-confirm').classList.add('hidden');
  document.getElementById('req-result').classList.add('hidden');
  document.getElementById('send-recipient').classList.add('hidden');
  if (name === 'home') refreshHome();
}

function showAuthTab(which) {
  document.getElementById('tab-login').classList.toggle('active', which === 'login');
  document.getElementById('tab-register').classList.toggle('active', which === 'register');
  document.getElementById('form-login').classList.toggle('hidden', which !== 'login');
  document.getElementById('form-register').classList.toggle('hidden', which !== 'register');
  document.getElementById('form-verify').classList.add('hidden');
  hideAuthError();
}

function showAuthError(code) {
  const el = document.getElementById('auth-error');
  el.textContent = tErr(code);
  el.classList.remove('hidden');
}
function hideAuthError() {
  document.getElementById('auth-error').classList.add('hidden');
}

function showErr(id, code) {
  const el = document.getElementById(id);
  el.textContent = tErr(code);
  el.classList.remove('hidden');
}

// ---------------------------------------------------------------------------
// Auth flows
// ---------------------------------------------------------------------------

let pendingPhone = null;

async function doRegister(ev) {
  ev.preventDefault();
  hideAuthError();
  try {
    const data = await api('POST', '/api/register', {
      name: document.getElementById('reg-name').value,
      nationalId: document.getElementById('reg-nid').value,
      phone: document.getElementById('reg-phone').value,
      pin: document.getElementById('reg-pin').value,
      isMerchant: document.getElementById('reg-merchant').checked
    });
    pendingPhone = data.phone;
    document.getElementById('form-register').classList.add('hidden');
    document.getElementById('form-verify').classList.remove('hidden');
    document.getElementById('verify-hint').textContent = t('otpSent')(data.phone, data.demoOtp);
  } catch (e) {
    showAuthError(e.message);
  }
  return false;
}

async function doVerify(ev) {
  ev.preventDefault();
  hideAuthError();
  try {
    const data = await api('POST', '/api/verify', {
      phone: pendingPhone,
      otp: document.getElementById('verify-otp').value.trim()
    });
    onLoggedIn(data);
  } catch (e) {
    showAuthError(e.message);
  }
  return false;
}

async function doLogin(ev) {
  ev.preventDefault();
  hideAuthError();
  try {
    const data = await api('POST', '/api/login', {
      phone: document.getElementById('login-phone').value,
      pin: document.getElementById('login-pin').value
    });
    onLoggedIn(data);
  } catch (e) {
    showAuthError(e.message);
  }
  return false;
}

function onLoggedIn(data) {
  token = data.token;
  me = data.user;
  localStorage.setItem('token', token);
  goto('home');
}

async function doLogout() {
  try { await api('POST', '/api/logout'); } catch (e) { /* ignore */ }
  token = null;
  me = null;
  localStorage.removeItem('token');
  goto('auth');
  showAuthTab('login');
}

// ---------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------

async function refreshHome() {
  try {
    const [meRes, txRes] = await Promise.all([
      api('GET', '/api/me'),
      api('GET', '/api/transactions')
    ]);
    me = meRes.user;
    document.getElementById('home-name').textContent = me.name;
    document.getElementById('home-phone').textContent = me.phone;
    document.getElementById('home-balance').textContent = fmt(me.balance);
    document.getElementById('merchant-badge').classList.toggle('hidden', !me.isMerchant);

    const list = document.getElementById('tx-list');
    list.innerHTML = '';
    const txs = txRes.transactions;
    document.getElementById('tx-empty').classList.toggle('hidden', txs.length > 0);
    for (const tx of txs.slice(0, 15)) {
      const li = document.createElement('li');
      const left = document.createElement('div');
      const who = document.createElement('div');
      who.className = 'tx-who';
      who.textContent = tx.counterparty;
      const note = document.createElement('div');
      note.className = 'tx-note';
      note.textContent = tx.note || new Date(tx.createdAt).toLocaleString(lang === 'ar' ? 'ar-SY' : 'en-GB');
      left.append(who, note);
      const amt = document.createElement('div');
      amt.className = 'tx-amt ' + tx.direction;
      amt.textContent = (tx.direction === 'in' ? '+' : '−') + fmt(tx.amount) + ' SYP';
      li.append(left, amt);
      list.appendChild(li);
    }
  } catch (e) {
    if (e.message === 'unauthorized') doLogout();
  }
}

// ---------------------------------------------------------------------------
// Send money
// ---------------------------------------------------------------------------

async function resolveRecipient() {
  const phone = document.getElementById('send-phone').value.trim();
  const out = document.getElementById('send-recipient');
  out.classList.add('hidden');
  if (!phone) return;
  try {
    const data = await api('GET', '/api/resolve?phone=' + encodeURIComponent(phone));
    out.textContent = t('sendingTo')(data.name);
    out.classList.remove('hidden');
  } catch (e) { /* leave hidden; send will surface errors */ }
}

async function doSend(ev) {
  ev.preventDefault();
  document.getElementById('send-error').classList.add('hidden');
  document.getElementById('send-success').classList.add('hidden');
  try {
    const data = await api('POST', '/api/send', {
      toPhone: document.getElementById('send-phone').value,
      amount: Number(document.getElementById('send-amount').value),
      note: document.getElementById('send-note').value
    });
    const box = document.getElementById('send-success');
    box.textContent = t('sentOk')(Number(document.getElementById('send-amount').value), data.recipient);
    box.classList.remove('hidden');
    ev.target.reset();
    document.getElementById('send-recipient').classList.add('hidden');
  } catch (e) {
    showErr('send-error', e.message);
  }
  return false;
}

// ---------------------------------------------------------------------------
// Pay with code
// ---------------------------------------------------------------------------

let currentPayCode = null;

async function lookupCode(ev) {
  ev.preventDefault();
  document.getElementById('pay-error').classList.add('hidden');
  document.getElementById('pay-success').classList.add('hidden');
  document.getElementById('pay-confirm').classList.add('hidden');
  const code = document.getElementById('pay-code').value.trim().toUpperCase();
  try {
    const data = await api('GET', '/api/request-info?code=' + encodeURIComponent(code));
    currentPayCode = data.code;
    document.getElementById('pay-merchant').textContent = data.merchant;
    document.getElementById('pay-amount').textContent = fmt(data.amount);
    document.getElementById('pay-note').textContent = data.note || '—';
    document.getElementById('pay-note-row').style.display = data.note ? '' : 'none';
    document.getElementById('pay-confirm').classList.remove('hidden');
  } catch (e) {
    showErr('pay-error', e.message);
  }
  return false;
}

async function confirmPay() {
  document.getElementById('pay-error').classList.add('hidden');
  try {
    const data = await api('POST', '/api/pay', { code: currentPayCode });
    document.getElementById('pay-confirm').classList.add('hidden');
    const box = document.getElementById('pay-success');
    box.textContent = t('paidOk')(data.amount, data.merchant);
    box.classList.remove('hidden');
    document.getElementById('pay-code').value = '';
  } catch (e) {
    showErr('pay-error', e.message);
  }
}

// ---------------------------------------------------------------------------
// Top up (cash in)
// ---------------------------------------------------------------------------

async function doTopup(ev) {
  ev.preventDefault();
  document.getElementById('topup-error').classList.add('hidden');
  document.getElementById('topup-success').classList.add('hidden');
  const amount = Number(document.getElementById('topup-amount').value);
  try {
    await api('POST', '/api/topup', {
      amount,
      agentCode: document.getElementById('topup-agent').value
    });
    const box = document.getElementById('topup-success');
    box.textContent = t('topupOk')(amount);
    box.classList.remove('hidden');
    ev.target.reset();
  } catch (e) {
    showErr('topup-error', e.message);
  }
  return false;
}

// ---------------------------------------------------------------------------
// Request payment (merchant)
// ---------------------------------------------------------------------------

async function doRequest(ev) {
  ev.preventDefault();
  document.getElementById('req-error').classList.add('hidden');
  clearInterval(pollTimer);
  try {
    const data = await api('POST', '/api/request', {
      amount: Number(document.getElementById('req-amount').value),
      note: document.getElementById('req-note').value
    });
    document.getElementById('req-code').textContent = data.code;
    document.getElementById('req-amount-show').textContent = fmt(data.amount);
    const statusEl = document.getElementById('req-status');
    statusEl.textContent = t('waitingPayment');
    document.getElementById('req-result').classList.remove('hidden');

    // Poll until the customer pays.
    pollTimer = setInterval(async () => {
      try {
        const st = await api('GET', '/api/request-status?code=' + encodeURIComponent(data.code));
        if (st.status === 'paid') {
          clearInterval(pollTimer);
          statusEl.textContent = t('paidBy')(st.paidBy);
        }
      } catch (e) { /* keep polling */ }
    }, 3000);
  } catch (e) {
    showErr('req-error', e.message);
  }
  return false;
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

applyLang();
(async () => {
  if (token) {
    try {
      const data = await api('GET', '/api/me');
      me = data.user;
      goto('home');
      return;
    } catch (e) {
      token = null;
      localStorage.removeItem('token');
    }
  }
  goto('auth');
})();
