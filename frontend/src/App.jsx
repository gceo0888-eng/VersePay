import React, { useEffect, useMemo, useState } from 'react';
import HomeView from './components/HomeView';
import HistoryView from './components/HistoryView';
import PaymentsView from './components/PaymentsView';
import ProfileView from './components/ProfileView';
import { formatIDR } from './utils/versePayFormat';
import { MAX_WALLET_BALANCE } from './utils/walletLimits';
import './styles/liquid-glass.css';

const STORAGE_KEY = 'versepay_app_state_v1';

const DEFAULT_WALLET = {
  owner: 'Vanz',
  phone: '+6281234567891',
  walletId: 'VP-8820-9012',
  balance: 1488579,
};

const DEFAULT_TRANSACTIONS = [
  {
    id: 'VP-485803',
    title: 'Pembayaran QRIS',
    counterparty: '50421',
    amount: -50421,
    adminFee: 0,
    authMethod: 'qris',
    createdAt: '2026-12-29T19:18:00+07:00',
  },
  {
    id: 'VP-485710',
    title: 'Top-Up Saldo',
    counterparty: 'QRIS Top-Up',
    amount: 500000,
    adminFee: 0,
    authMethod: 'qris',
    createdAt: '2026-12-28T14:20:00+07:00',
  },
  {
    id: 'VP-485601',
    title: 'Top-Up Saldo',
    counterparty: 'QRIS Top-Up',
    amount: 1000000,
    adminFee: 0,
    authMethod: 'qris',
    createdAt: '2026-12-25T09:05:00+07:00',
  },
];

function loadInitialState() {
  if (typeof window === 'undefined') {
    return {
      wallet: DEFAULT_WALLET,
      transactions: DEFAULT_TRANSACTIONS,
      hideBalance: false,
      pin: '123456',
      biometricEnabled: true,
      notificationsEnabled: true,
      language: 'id',
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        wallet: DEFAULT_WALLET,
        transactions: DEFAULT_TRANSACTIONS,
        hideBalance: false,
        pin: '123456',
        biometricEnabled: true,
        notificationsEnabled: true,
        language: 'id',
      };
    }
    const parsed = JSON.parse(raw);
    return {
      wallet: { ...DEFAULT_WALLET, ...(parsed.wallet || {}) },
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions
        : DEFAULT_TRANSACTIONS,
      hideBalance: Boolean(parsed.hideBalance),
      pin: parsed.pin || '123456',
      biometricEnabled:
        typeof parsed.biometricEnabled === 'boolean' ? parsed.biometricEnabled : true,
      notificationsEnabled:
        typeof parsed.notificationsEnabled === 'boolean' ? parsed.notificationsEnabled : true,
      language: parsed.language || 'id',
    };
  } catch {
    return {
      wallet: DEFAULT_WALLET,
      transactions: DEFAULT_TRANSACTIONS,
      hideBalance: false,
      pin: '123456',
      biometricEnabled: true,
      notificationsEnabled: true,
      language: 'id',
    };
  }
}

function HomeNavIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
    </svg>
  );
}

function HistoryNavIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" strokeLinecap="round" />
    </svg>
  );
}

function QrisNavIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" />
      <rect x="7" y="7" width="4" height="4" rx="0.8" />
      <rect x="13" y="7" width="4" height="4" rx="0.8" />
      <rect x="7" y="13" width="4" height="4" rx="0.8" />
    </svg>
  );
}

function PaymentsNavIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M22 2 11 13" strokeLinecap="round" />
      <path d="m22 2-7 20-4-9-9-4 20-7Z" strokeLinejoin="round" />
    </svg>
  );
}

function ProfileNavIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20a8 8 0 0 1 16 0" />
    </svg>
  );
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [activeTab, setActiveTab] = useState('home');
  const [wallet, setWallet] = useState(initial.wallet);
  const [transactions, setTransactions] = useState(initial.transactions);
  const [hideBalance, setHideBalance] = useState(initial.hideBalance);
  const [pin, setPin] = useState(initial.pin);
  const [biometricEnabled, setBiometricEnabled] = useState(initial.biometricEnabled);
  const [notificationsEnabled, setNotificationsEnabled] = useState(initial.notificationsEnabled);
  const [language, setLanguage] = useState(initial.language);

  const [selectedHistoryTx, setSelectedHistoryTx] = useState(null);
  const [hideBottomNav, setHideBottomNav] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          wallet,
          transactions,
          hideBalance,
          pin,
          biometricEnabled,
          notificationsEnabled,
          language,
        })
      );
    } catch {
      // Abaikan jika storage penuh
    }
  }, [wallet, transactions, hideBalance, pin, biometricEnabled, notificationsEnabled, language]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  function showToast(message) {
    setToast(String(message || ''));
  }

  function handleTopUp(amountToAdd = 250000) {
    const clean = Math.max(0, Math.floor(Number(amountToAdd) || 0));
    if (clean <= 0) return;
    const current = Number(wallet.balance || 0);
    if (current + clean > MAX_WALLET_BALANCE) {
      showToast(`Batas saldo maksimal ${formatIDR(MAX_WALLET_BALANCE)}`);
      return;
    }

    const tx = {
      id: `VP-${Math.floor(100000 + Math.random() * 900000)}`,
      title: 'Top-Up Saldo',
      counterparty: 'QRIS Top-Up',
      amount: clean,
      adminFee: 0,
      authMethod: 'qris',
      createdAt: new Date().toISOString(),
    };

    setWallet((prev) => ({ ...prev, balance: Number(prev.balance || 0) + clean }));
    setTransactions((prev) => [tx, ...prev]);
    showToast(`Top-up ${formatIDR(clean)} berhasil`);
  }

  async function handleSendMoney(payload) {
    const amount = Math.max(0, Math.floor(Number(payload?.amount || 0)));
    const currentBalance = Number(wallet.balance || 0);

    if (amount <= 0) {
      showToast('Nominal transfer tidak valid');
      throw new Error('INVALID_AMOUNT');
    }
    if (amount > currentBalance) {
      showToast('Saldo tidak mencukupi');
      throw new Error('INSUFFICIENT_BALANCE');
    }

    await new Promise((resolve) => window.setTimeout(resolve, 1500));

    const recipientName = payload?.recipientName || payload?.recipient || 'Pengguna VersePay';
    const recipientPhone = payload?.recipient || '';
    const tx = {
      id: `VP-${Math.floor(100000 + Math.random() * 900000)}`,
      title: payload?.note || `Transfer ke ${recipientName}`,
      counterparty: recipientPhone ? `${recipientName} • ${recipientPhone}` : recipientName,
      recipient: recipientPhone,
      amount: -amount,
      adminFee: 0,
      authMethod: payload?.authMethod || 'transfer',
      createdAt: new Date().toISOString(),
    };

    setWallet((prev) => ({
      ...prev,
      balance: Math.max(0, Number(prev.balance || 0) - amount),
    }));
    setTransactions((prev) => [tx, ...prev]);

    return tx;
  }

  function handleOpenReceipt(receiptOrTx) {
    if (!receiptOrTx) {
      setActiveTab('history');
      return;
    }

    const matched =
      (receiptOrTx.id && transactions.find((t) => t.id === receiptOrTx.id)) ||
      (receiptOrTx.amount !== undefined
        ? {
            id: receiptOrTx.id || `VP-${Math.floor(100000 + Math.random() * 900000)}`,
            title: receiptOrTx.title || `Transfer ke ${receiptOrTx.recipientName || 'VersePay'}`,
            counterparty: receiptOrTx.counterparty || receiptOrTx.recipientName || receiptOrTx.recipient || 'VersePay',
            amount: receiptOrTx.amount < 0 ? receiptOrTx.amount : -Math.abs(Number(receiptOrTx.amount || 0)),
            adminFee: 0,
            authMethod: receiptOrTx.authMethod || 'transfer',
            createdAt: receiptOrTx.createdAt || new Date().toISOString(),
          }
        : transactions[0] || null);

    setSelectedHistoryTx(matched);
    setActiveTab('history');
  }

  function handleUpdateProfile(patch) {
    setWallet((prev) => ({
      ...prev,
      owner: patch?.owner || prev.owner,
      phone: patch?.phone || prev.phone,
    }));
  }

  function handleChangePin(nextPin) {
    setPin(nextPin);
    showToast('PIN transaksi diperbarui');
  }

  function handleLogout() {
    setActiveTab('home');
    showToast('Sesi lokal ditutup');
  }

  return (
    <div className={`lg-app ${hideBottomNav ? 'vp-hide-nav' : ''}`}>
      {toast && (
        <div className="lg-toast-wrap">
          <button type="button" className="lg-toast" onClick={() => setToast('')}>
            {toast}
          </button>
        </div>
      )}

      <main className="lg-container">
        {activeTab === 'home' && (
          <HomeView
            wallet={wallet}
            transactions={transactions}
            hideBalance={hideBalance}
            onToggleHideBalance={(nextVal) =>
              setHideBalance(typeof nextVal === 'boolean' ? nextVal : !hideBalance)
            }
            onOpenTopUp={() => handleTopUp(250000)}
            onOpenSend={() => setActiveTab('payments')}
            onOpenQris={() => setActiveTab('profile')}
            onOpenService={() => setActiveTab('payments')}
            onOpenHistory={() => {
              setSelectedHistoryTx(null);
              setActiveTab('history');
            }}
            onOpenTxDetail={(tx) => {
              setSelectedHistoryTx(tx);
              setActiveTab('history');
            }}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            transactions={transactions}
            initialTx={selectedHistoryTx}
            onClearInitialTx={() => setSelectedHistoryTx(null)}
            onDetailVisibilityChange={setHideBottomNav}
            onNotice={showToast}
          />
        )}

        {activeTab === 'payments' && (
          <PaymentsView
            wallet={wallet}
            onSendMoney={handleSendMoney}
            onOpenReceipt={handleOpenReceipt}
            onNotice={showToast}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            wallet={wallet}
            pin={pin}
            biometricEnabled={biometricEnabled}
            notificationsEnabled={notificationsEnabled}
            language={language}
            onUpdateProfile={handleUpdateProfile}
            onChangePin={handleChangePin}
            onToggleBiometric={setBiometricEnabled}
            onToggleNotifications={setNotificationsEnabled}
            onChangeLanguage={setLanguage}
            onSubMenuChange={setHideBottomNav}
            onLogout={handleLogout}
            onNotice={showToast}
          />
        )}
      </main>

      <nav className="lg-nav-wrap" aria-label="Navigasi utama">
        <div className="lg-nav-pill">
          <button
            type="button"
            className={`lg-nav-btn ${activeTab === 'home' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('home')}
          >
            <HomeNavIcon />
            <span>Home</span>
          </button>

          <button
            type="button"
            className={`lg-nav-btn ${activeTab === 'history' ? 'is-active' : ''}`}
            onClick={() => {
              setSelectedHistoryTx(null);
              setActiveTab('history');
            }}
          >
            <HistoryNavIcon />
            <span>History</span>
          </button>

          <button
            type="button"
            className="lg-nav-fab"
            onClick={() => setActiveTab('profile')}
          >
            <QrisNavIcon />
            <span>QRIS</span>
          </button>

          <button
            type="button"
            className={`lg-nav-btn ${activeTab === 'payments' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('payments')}
          >
            <PaymentsNavIcon />
            <span>Payments</span>
          </button>

          <button
            type="button"
            className={`lg-nav-btn ${activeTab === 'profile' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <ProfileNavIcon />
            <span>Profile</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
