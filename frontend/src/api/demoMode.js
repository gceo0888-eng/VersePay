export const IS_DEMO_MODE = true;

const STORAGE_KEY = 'versepay_orb_demo_v1';

const DEFAULT_STATE = {
  user: {
    id: '550e8400-e29b-41d4-a716-446655440000',
    email: 'demo@versepay.id',
    username: 'versepay_user',
    fullName: 'Pengguna VersePay',
    isActive: true,
    isLocked: false,
    createdAt: new Date().toISOString(),
  },
  accessToken: 'demo-access-token-versepay',
  refreshToken: 'demo-refresh-token-versepay',
  wallet: {
    id: '660e8400-e29b-41d4-a716-446655440001',
    balance: 100000.0,
    currency: 'IDR',
    walletTag: '@versepay88',
    createdAt: new Date().toISOString(),
  },
  transactions: [
    {
      id: '770e8400-e29b-41d4-a716-446655440002',
      senderWalletId: 'SYSTEM',
      receiverWalletId: '660e8400-e29b-41d4-a716-446655440001',
      senderWalletTag: '@versepay_system',
      receiverWalletTag: '@versepay88',
      amount: 100000.0,
      type: 'RECEIVED',
      status: 'SUCCESS',
      note: 'Saldo Awal Demo VersePay',
      referenceId: 'VP-REF-INIT001',
      createdAt: new Date().toISOString(),
    },
  ],
  notifications: [
    {
      id: '880e8400-e29b-41d4-a716-446655440003',
      type: 'TRANSFER_RECEIVED',
      title: 'Saldo Masuk',
      message: 'Kamu menerima Rp100.000 saldo awal demo VersePay.',
      isRead: false,
      createdAt: new Date().toISOString(),
    },
  ],
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_STATE));
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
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
    // Abaikan jika storage penuh
  }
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

function orbResponse(config, status, success, message, data = null) {
  return Promise.resolve({
    data: {
      success,
      message,
      data,
    },
    status,
    statusText: status === 200 || status === 201 ? 'OK' : 'Bad Request',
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

  // 1. Register (POST /api/auth/register)
  if (method === 'post' && path.includes('/auth/register')) {
    const cleanUsername = (body.username || body.email?.split('@')[0] || 'user_demo').replace(/[^a-zA-Z0-9_]/g, '');
    state.user = {
      ...state.user,
      email: body.email || state.user.email,
      username: cleanUsername,
      fullName: body.fullName || body.name || cleanUsername,
    };
    state.wallet.walletTag = `@${cleanUsername}`;
    saveState(state);

    return orbResponse(config, 201, true, 'Registration successful', {
      accessToken: state.accessToken,
      refreshToken: state.refreshToken,
      user: state.user,
    });
  }

  // 2. Login (POST /api/auth/login)
  if (method === 'post' && path.includes('/auth/login')) {
    if (body.email) state.user.email = body.email;
    if (body.username) state.user.username = body.username;
    saveState(state);

    return orbResponse(config, 200, true, 'Login successful', {
      accessToken: state.accessToken,
      refreshToken: state.refreshToken,
      user: state.user,
    });
  }

  // 3. Refresh Token (POST /api/auth/refresh)
  if (method === 'post' && path.includes('/auth/refresh')) {
    return orbResponse(config, 200, true, 'Token refreshed', {
      accessToken: state.accessToken,
      refreshToken: state.refreshToken,
    });
  }

  // 4. User Profile (GET / PUT /api/users/me)
  if (path.includes('/users/me')) {
    if (method === 'put' && body.fullName) {
      state.user.fullName = body.fullName;
      saveState(state);
    }
    return orbResponse(config, 200, true, 'User profile fetched', state.user);
  }

  // 5. Search Users (GET /api/users/search)
  if (method === 'get' && path.includes('/users/search')) {
    return orbResponse(config, 200, true, 'Users found', [
      {
        id: 'usr-02',
        username: 'budi_santoso',
        fullName: 'Budi Santoso',
        walletTag: '@budi_santoso',
      },
      {
        id: 'usr-03',
        username: 'warung_kopi',
        fullName: 'Warung Kopi Nusantara',
        walletTag: '@warung_kopi',
      },
    ]);
  }

  // 6. Wallet Info (GET /api/wallet/me)
  if (method === 'get' && path.includes('/wallet/me')) {
    return orbResponse(config, 200, true, 'Wallet fetched', state.wallet);
  }

  // 7. Wallet QR Base64 PNG (GET /api/wallet/qr)
  if (method === 'get' && path.includes('/wallet/qr')) {
    // 1x1 pixel transparent PNG base64 placeholder agar tag <img src="data:image/png;base64,..."> tidak broken
    const dummyPngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    return orbResponse(config, 200, true, 'QR generated', {
      qrCode: dummyPngBase64,
      qrImage: `data:image/png;base64,${dummyPngBase64}`,
      walletTag: state.wallet.walletTag,
    });
  }

  // 8. Send Money / P2P Transfer (POST /api/transactions/send)
  if (method === 'post' && path.includes('/transactions/send')) {
    const amount = Number(body.amount || 0);
    const receiverTag = body.receiverWalletTag || '@teman_versepay';

    if (!amount || amount <= 0) {
      return orbResponse(config, 400, false, 'Nominal harus lebih dari 0', null);
    }
    if (state.wallet.balance < amount) {
      return orbResponse(config, 400, false, 'Saldo tidak mencukupi', null);
    }

    state.wallet.balance -= amount;
    const referenceId = `VP-REF-${Date.now().toString().slice(-6)}`;
    const newTx = {
      id: `tx-${Date.now()}`,
      senderWalletId: state.wallet.id,
      receiverWalletId: 'RECEIVER-DEMO',
      senderWalletTag: state.wallet.walletTag,
      receiverWalletTag: receiverTag,
      amount,
      type: 'SENT',
      status: 'SUCCESS',
      note: body.note || 'Transfer Demo VersePay',
      referenceId,
      createdAt: new Date().toISOString(),
    };

    state.transactions = [newTx, ...state.transactions];
    saveState(state);

    return orbResponse(config, 200, true, 'Transfer successful', {
      referenceId,
      newBalance: state.wallet.balance,
      transaction: newTx,
    });
  }

  // 9. Transaction History (GET /api/transactions)
  if (method === 'get' && path.includes('/transactions')) {
    return orbResponse(config, 200, true, 'Transactions fetched', {
      content: state.transactions,
      transactions: state.transactions,
      totalElements: state.transactions.length,
      totalPages: 1,
      number: 0,
    });
  }

  // 10. Notifications (GET /api/notifications)
  if (path.includes('/notifications')) {
    return orbResponse(config, 200, true, 'Notifications fetched', state.notifications);
  }

  // Fallback untuk endpoint lainnya
  return orbResponse(config, 200, true, 'Demo OK', {});
}
