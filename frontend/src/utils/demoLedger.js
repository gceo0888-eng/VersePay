const STORAGE_KEY = 'versepay_demo_state_v1';

export const DEFAULT_DEMO_STATE = {
  loggedIn: true,
  pin: '123456',
  biometricEnabled: true,
  notificationsEnabled: true,
  language: 'id',
  wallet: {
    walletId: 'VP-8820-9012',
    balance: 100000,
    qrPayload: 'VERSEPAY|VP-8820-9012|STATIC',
    qrAmount: 0,
    owner: 'Pengguna VersePay',
    phone: '+6281234567890',
    kycStatus: 'Terverifikasi',
  },
  transactions: [
    {
      id: 'VP-INIT-001',
      title: 'Saldo Awal Demo',
      note: 'Saldo Awal Demo',
      counterparty: 'VersePay Sandbox',
      amount: 100000,
      adminFee: 0,
      status: 'SUCCESS',
      category: 'topup',
      authMethod: 'system',
      createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    },
  ],
};

export function loadDemoState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DEMO_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_DEMO_STATE,
      ...parsed,
      wallet: { ...DEFAULT_DEMO_STATE.wallet, ...(parsed?.wallet || {}) },
      transactions: Array.isArray(parsed?.transactions)
        ? parsed.transactions
        : DEFAULT_DEMO_STATE.transactions,
    };
  } catch {
    return structuredClone(DEFAULT_DEMO_STATE);
  }
}

export function saveDemoState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan jika storage penuh atau dibatasi
  }
}

export function resetDemoState() {
  const fresh = structuredClone(DEFAULT_DEMO_STATE);
  saveDemoState(fresh);
  return fresh;
}

export function applyDemoTransaction(state, payload) {
  const amount = Number(payload?.amount || 0);
  const adminFee = Number(payload?.adminFee || 0);
  const isTopUp = payload?.type === 'TOP_UP' || amount > 0;

  if (!Number.isFinite(amount) || amount === 0) {
    return { ok: false, message: 'Nominal transaksi tidak valid.' };
  }

  const currentBalance = Number(state.wallet.balance || 0);
  if (!isTopUp) {
    const debit = Math.abs(amount);
    if (currentBalance < debit) {
      return { ok: false, message: 'Saldo tidak mencukupi untuk transaksi ini.' };
    }
  }

  const signedAmount = isTopUp ? Math.abs(amount) : -Math.abs(amount);
  const nextBalance = currentBalance + signedAmount;
  const txId = `VP-${Date.now().toString().slice(-6)}`;
  const note = payload?.note || payload?.title || (isTopUp ? 'Top-Up Saldo' : 'Pembayaran VersePay');
  const counterparty = payload?.recipient || 'VersePay';

  const labelLower = String(note).toLowerCase();
  const category = isTopUp
    ? 'topup'
    : payload?.category ||
      (labelLower.includes('transfer')
        ? 'transfer'
        : labelLower.includes('qris')
          ? 'qris'
          : labelLower.includes('diamond') || labelLower.includes('voucher') || labelLower.includes('game')
            ? 'game'
            : labelLower.includes('e-wallet') || labelLower.includes('dana') || labelLower.includes('gopay')
              ? 'ewallet'
              : 'ppob');

  const tx = {
    id: txId,
    title: note,
    note,
    counterparty,
    amount: signedAmount,
    adminFee,
    status: 'SUCCESS',
    category,
    authMethod: payload?.authMethod || (isTopUp ? 'qris' : 'pin'),
    createdAt: new Date().toISOString(),
  };

  const nextState = {
    ...state,
    wallet: {
      ...state.wallet,
      balance: nextBalance,
    },
    transactions: [tx, ...state.transactions],
  };

  saveDemoState(nextState);
  return { ok: true, state: nextState, transaction: tx };
}
