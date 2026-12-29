const STORAGE_KEY = 'versepay_demo_ledger_v1';

export const DEFAULT_DEMO_STATE = {
  loggedIn: true,
  locked: false,
  autoLockEnabled: true,
  pin: '246810',
  registeredPhones: ['+6281234567890'],
  biometricEnabled: true,
  notificationsEnabled: true,
  language: 'id',
  wallet: {
    owner: 'Pengguna VersePay',
    phone: '+6281234567890',
    walletId: 'VP-8820-9012',
    balance: 137500,
    qrPayload: 'VERSEPAY|VP-8820-9012|STATIC',
    qrAmount: 0,
  },
  transactions: [
    {
      id: 'VP-INIT-001',
      title: 'Saldo Awal Demo',
      counterparty: 'VersePay Sandbox',
      amount: 100000,
      adminFee: 0,
      category: 'topup',
      status: 'SUCCESS',
      authMethod: 'system',
      createdAt: '2026-12-28T12:04:00.000Z',
    },
    {
      id: 'VP-INIT-002',
      title: 'Voucher MLBB 86 Diamonds',
      counterparty: 'Moonton Official',
      amount: -22500,
      adminFee: 1500,
      category: 'game',
      status: 'SUCCESS',
      authMethod: 'pin',
      createdAt: '2026-12-28T14:20:00.000Z',
    },
    {
      id: 'VP-INIT-003',
      title: 'Top-Up DANA Instan',
      counterparty: '081234567890',
      amount: -50000,
      adminFee: 1000,
      category: 'ewallet',
      status: 'SUCCESS',
      authMethod: 'biometric',
      createdAt: '2026-12-28T16:45:00.000Z',
    },
    {
      id: 'VP-INIT-004',
      title: 'Cashback Promo Pengguna Baru',
      counterparty: 'VersePay Rewards',
      amount: 110000,
      adminFee: 0,
      category: 'promo',
      status: 'SUCCESS',
      authMethod: 'system',
      createdAt: '2026-12-28T18:10:00.000Z',
    },
  ],
};

export function loadDemoState() {
  if (typeof window === 'undefined') return DEFAULT_DEMO_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DEMO_STATE;
    const parsed = JSON.parse(raw);
    const phones = Array.isArray(parsed.registeredPhones) && parsed.registeredPhones.length > 0
      ? parsed.registeredPhones
      : DEFAULT_DEMO_STATE.registeredPhones;
    return {
      ...DEFAULT_DEMO_STATE,
      ...parsed,
      locked: false,
      registeredPhones: phones,
      wallet: {
        ...DEFAULT_DEMO_STATE.wallet,
        ...(parsed.wallet || {}),
      },
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions
        : DEFAULT_DEMO_STATE.transactions,
    };
  } catch {
    return DEFAULT_DEMO_STATE;
  }
}

export function saveDemoState(state) {
  if (typeof window === 'undefined') return;
  try {
    const { locked: _locked, ...persistable } = state;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persistable));
  } catch {
    // Abaikan error quota storage
  }
}

export function applyDemoTransaction(state, payload) {
  const numericAmount = Number(payload?.amount || 0);
  const adminFee = Math.max(0, Number(payload?.adminFee || 0));
  if (!Number.isFinite(numericAmount) || numericAmount === 0) {
    return { ok: false, message: 'Nominal transaksi tidak valid.' };
  }

  const currentBalance = Number(state.wallet?.balance || 0);
  const nextBalance = currentBalance + numericAmount;
  if (nextBalance < 0) {
    return { ok: false, message: 'Saldo tidak mencukupi.' };
  }

  const isCredit = numericAmount > 0;
  const tx = {
    id: `VP-${Math.floor(100000 + Math.random() * 900000)}`,
    title: payload.note || (isCredit ? 'Saldo Masuk' : 'Transaksi Keluar'),
    counterparty: payload.recipient || 'VersePay User',
    amount: numericAmount,
    adminFee,
    category: payload.category || (isCredit ? 'topup' : 'transfer'),
    status: 'SUCCESS',
    authMethod: payload.authMethod || 'pin',
    createdAt: new Date().toISOString(),
  };

  const nextState = {
    ...state,
    wallet: {
      ...state.wallet,
      balance: nextBalance,
    },
    transactions: [tx, ...(state.transactions || [])],
  };

  saveDemoState(nextState);
  return { ok: true, state: nextState, transaction: tx };
}
