import { MAX_WALLET_BALANCE, validateTopUpAmount } from './walletLimits';

const STORAGE_KEY = 'versepay_demo_state_v1';

const DEFAULT_DEMO_STATE = {
  loggedIn: true,
  pin: '123456',
  biometricEnabled: true,
  notificationsEnabled: true,
  language: 'id',
  registeredPhones: ['6289876543211'],
  wallet: {
    owner: 'Pengguna 3211',
    phone: '6289876543211',
    walletId: 'VP-8820-9012',
    balance: 250000,
    qrPayload: 'VERSEPAY|VP-8820-9012|STATIC',
    qrAmount: 0,
  },
  transactions: [
    {
      id: 'VP-900101',
      title: 'Top-Up Saldo',
      counterparty: 'QRIS Top-Up',
      amount: 250000,
      adminFee: 0,
      authMethod: 'qris',
      category: 'topup',
      createdAt: '2026-12-29T06:00:00.000Z',
    },
  ],
};

function sanitizeState(raw) {
  const base = raw && typeof raw === 'object' ? raw : {};
  const wallet = {
    ...DEFAULT_DEMO_STATE.wallet,
    ...(base.wallet && typeof base.wallet === 'object' ? base.wallet : {}),
  };
  const numericBalance = Math.max(0, Number(wallet.balance) || 0);
  wallet.balance = Math.min(numericBalance, MAX_WALLET_BALANCE);

  const transactions = Array.isArray(base.transactions)
    ? base.transactions
    : DEFAULT_DEMO_STATE.transactions;

  return {
    ...DEFAULT_DEMO_STATE,
    ...base,
    registeredPhones: Array.isArray(base.registeredPhones)
      ? base.registeredPhones
      : DEFAULT_DEMO_STATE.registeredPhones,
    wallet,
    transactions,
  };
}

export function loadDemoState() {
  if (typeof window === 'undefined') return DEFAULT_DEMO_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DEMO_STATE;
    return sanitizeState(JSON.parse(raw));
  } catch {
    return DEFAULT_DEMO_STATE;
  }
}

export function saveDemoState(nextState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeState(nextState)));
  } catch {
    // Abaikan jika storage penuh atau diblokir
  }
}

export function applyDemoTransaction(state, payload = {}) {
  const current = sanitizeState(state);
  const currentBalance = Number(current.wallet.balance || 0);
  const rawAmount = Number(payload.amount || 0);
  const adminFee = Math.max(0, Number(payload.adminFee || 0));

  if (!Number.isFinite(rawAmount) || rawAmount === 0) {
    return { ok: false, message: 'Nominal transaksi tidak valid.', state: current };
  }

  const isIncoming = payload.type === 'TOP_UP' || rawAmount > 0;
  const absAmount = Math.abs(rawAmount);

  if (isIncoming) {
    const check = validateTopUpAmount(currentBalance, absAmount);
    if (!check.ok) {
      return { ok: false, message: check.message, state: current };
    }
  } else if (currentBalance < absAmount) {
    return { ok: false, message: 'Saldo tidak mencukupi.', state: current };
  }

  const nextBalance = isIncoming
    ? Math.min(MAX_WALLET_BALANCE, currentBalance + absAmount)
    : Math.max(0, currentBalance - absAmount);

  const txId = `VP-${Math.floor(100000 + Math.random() * 900000)}`;
  const transaction = {
    id: txId,
    title: payload.note || (isIncoming ? 'Top-Up Saldo' : 'Transaksi Keluar'),
    counterparty: payload.recipient || (isIncoming ? 'QRIS Top-Up' : 'VersePay'),
    amount: isIncoming ? absAmount : -absAmount,
    adminFee,
    authMethod: payload.authMethod || (isIncoming ? 'qris' : 'pin'),
    category: payload.category || (isIncoming ? 'topup' : 'payments'),
    createdAt: new Date().toISOString(),
  };

  const nextState = sanitizeState({
    ...current,
    wallet: {
      ...current.wallet,
      balance: nextBalance,
    },
    transactions: [transaction, ...current.transactions],
  });

  saveDemoState(nextState);
  return { ok: true, state: nextState, transaction };
}
