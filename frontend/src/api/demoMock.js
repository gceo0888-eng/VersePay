export const IS_DEMO_MODE = true;

const STORAGE_KEY = 'versepay_demo_state_v1';

const DEFAULT_STATE = {
  user: {
    id: 'usr_demo_01',
    name: 'Pengguna VersePay',
    phone: '+6281234567890',
    email: 'demo@versepay.id',
    pinSet: true,
  },
  token: 'demo-jwt-token-versepay',
  wallet: {
    walletId: 'VP-8820-9012',
    balance: 100000,
    currency: 'IDR',
    qrPayload: 'VERSEPAY|VP-8820-9012|DEMO',
  },
  transactions: [
    {
      id: 'trx_init_01',
      type: 'TOP_UP',
      title: 'Saldo Awal Demo',
      counterparty: 'VersePay Sandbox',
      amount: 100000,
      status: 'SUCCESS',
      createdAt: new Date().toISOString(),
    },
  ],
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_STATE));
      return structuredClone ? structuredClone(DEFAULT_STATE) : JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
    return JSON.parse(raw);
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan jika storage penuh di WebView
  }
}

export function resetDemoState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_STATE));
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function parseBody(data) {
  if (!data) return {};
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return data;
}

function buildResponse(config, status, data) {
  return Promise.resolve({
    data,
    status,
    statusText: status === 200 ? 'OK' : 'Bad Request',
    headers: { 'x-versepay-demo': 'true' },
    config,
    request: {},
  });
}

export function demoAdapter(config) {
  const method = (config.method || 'get').toLowerCase();
  const rawUrl = config.url || '';
  const path = rawUrl.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
  const body = parseBody(config.data);
  const state = loadState();

  // 1. Register
  if (method === 'post' && path.endsWith('/api/auth/register')) {
    state.user = {
      ...state.user,
      name: body.name || state.user.name,
      phone: body.phone || state.user.phone,
      email: body.email || state.user.email,
      pinSet: true,
    };
    saveState(state);
    return buildResponse(config, 200, {
      token: state.token,
      user: state.user,
      message: 'Registrasi demo berhasil',
    });
  }

  // 2. Login
  if (method === 'post' && path.endsWith('/api/auth/login')) {
    if (body.phone) state.user.phone = body.phone;
    if (body.email) state.user.email = body.email;
    saveState(state);
    return buildResponse(config, 200, {
      token: state.token,
      user: state.user,
      message: 'Login demo berhasil',
    });
  }

  // 3. Wallet Profile / Balance
  if (method === 'get' && path.endsWith('/api/wallet/me')) {
    return buildResponse(config, 200, {
      ...state.wallet,
      owner: state.user.name,
      phone: state.user.phone,
    });
  }

  // 4. QRIS Payload / Generate
  if ((method === 'get' || method === 'post') && path.endsWith('/api/wallet/qr')) {
    const amount = Number(body.amount || 0);
    const payload = amount > 0
      ? `VERSEPAY|${state.wallet.walletId}|${amount}|${Date.now()}`
      : `VERSEPAY|${state.wallet.walletId}|STATIC`;
    state.wallet.qrPayload = payload;
    saveState(state);
    return buildResponse(config, 200, {
      walletId: state.wallet.walletId,
      qrString: payload,
      amount,
    });
  }

  // 5. Send / Transfer / QRIS Pay
  if (method === 'post' && path.endsWith('/api/transactions/send')) {
    const amount = Number(body.amount || 0);
    const isTopUp = body.type === 'TOP_UP' || body.mode === 'TOP_UP';

    if (!amount || amount <= 0) {
      return buildResponse(config, 400, { message: 'Nominal tidak valid' });
    }

    if (!isTopUp && state.wallet.balance < amount) {
      return buildResponse(config, 400, { message: 'Saldo demo tidak mencukupi' });
    }

    state.wallet.balance = isTopUp
      ? state.wallet.balance + amount
      : state.wallet.balance - amount;

    const tx = {
      id: `trx_${Date.now()}`,
      type: isTopUp ? 'TOP_UP' : (body.qrPayload ? 'QRIS_PAY' : 'TRANSFER'),
      title: isTopUp ? 'Top-Up Saldo (Demo)' : (body.note || 'Transfer VersePay'),
      counterparty: body.recipient || body.toWalletId || 'Merchant QRIS',
      amount: isTopUp ? amount : -amount,
      status: 'SUCCESS',
      createdAt: new Date().toISOString(),
    };

    state.transactions = [tx, ...state.transactions];
    saveState(state);

    return buildResponse(config, 200, {
      transaction: tx,
      balance: state.wallet.balance,
    });
  }

  // 6. Transaction History
  if (method === 'get' && path.endsWith('/api/transactions')) {
    return buildResponse(config, 200, {
      items: state.transactions,
      total: state.transactions.length,
    });
  }

  // Fallback aman untuk endpoint lain di mode demo
  return buildResponse(config, 200, { demo: true, path, transactions: state.transactions });
}

