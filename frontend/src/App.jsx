import React, { useEffect, useRef, useState } from 'react';
import api from './api/axios';
import LiquidGlassNav from './components/LiquidGlassNav';
import ProfileView from './components/ProfileView';
import PaymentsView from './components/PaymentsView';
import QrisView from './components/QrisView';
import HistoryView from './components/HistoryView';
import TopUpModal from './components/TopUpModal';
import TransferModal from './components/TransferModal';
import ConfirmTxModal from './components/ConfirmTxModal';
import RollingBalanceCounter from './components/RollingBalanceCounter';
import SecurityPinModal from './components/SecurityPinModal';
import ReceiptModal from './components/ReceiptModal';
import LandingAuthView from './components/LandingAuthView';
import { formatIDR } from './utils/versePayFormat';
import {
  applyDemoTransaction,
  loadDemoState,
  saveDemoState,
} from './utils/demoLedger';

const HOME_SHORTCUTS = [
  { id: 'pulsa', label: 'Pulsa', badge: 'TEL' },
  { id: 'pln', label: 'Token PLN', badge: '⚡' },
  { id: 'dana', label: 'DANA', badge: 'DN' },
  { id: 'gopay', label: 'GoPay', badge: 'GP' },
  { id: 'ff', label: 'Free Fire', badge: 'FF' },
  { id: 'data', label: 'Paket Data', badge: '5G' },
  { id: 'internet', label: 'Internet', badge: 'NET' },
  { id: 'pdam', label: 'Air PDAM', badge: 'H2O' },
];

function readTabFromHash() {
  if (typeof window === 'undefined') return 'home';
  const match = window.location.hash.match(/vp-tab=(home|history|qris|payments|profile)/);
  return match ? match[1] : 'home';
}

function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `vp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function App() {
  const [demoState, setDemoState] = useState(() => loadDemoState());
  const [activeTab, setActiveTab] = useState(() => readTabFromHash());
  const [paymentSeed, setPaymentSeed] = useState(null);
  const [showBalance, setShowBalance] = useState(true);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [confirmTx, setConfirmTx] = useState(null);
  const [pendingSecurityTx, setPendingSecurityTx] = useState(null);
  const [unlockPromptOpen, setUnlockPromptOpen] = useState(false);
  const [historyDetailOpen, setHistoryDetailOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [notice, setNotice] = useState('');
  const [submittingTx, setSubmittingTx] = useState(false);

  const toastTimerRef = useRef(null);
  const wasHiddenRef = useRef(false);
  const inFlightKeysRef = useRef(new Set());
  const wallet = demoState.wallet;
  const transactions = demoState.transactions;

  const hasOverlayOpen =
    topUpOpen ||
    transferOpen ||
    Boolean(confirmTx) ||
    Boolean(pendingSecurityTx) ||
    unlockPromptOpen ||
    Boolean(receipt) ||
    historyDetailOpen;

  function showToast(message) {
    if (!message) return;
    setNotice(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setNotice('');
    }, 2800);
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.body.classList.toggle('vp-hide-nav', !demoState.loggedIn || hasOverlayOpen);
    return () => {
      document.body.classList.remove('vp-hide-nav');
    };
  }, [demoState.loggedIn, hasOverlayOpen]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    function handleVisibility() {
      if (document.visibilityState === 'hidden') {
        wasHiddenRef.current = true;
      } else if (
        document.visibilityState === 'visible' &&
        wasHiddenRef.current &&
        demoState.loggedIn &&
        demoState.autoLockEnabled
      ) {
        wasHiddenRef.current = false;
        setUnlockPromptOpen(true);
      }
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [demoState.loggedIn, demoState.autoLockEnabled]);

  function navigateTab(nextTab, { pushHistory = true } = {}) {
    setHistoryDetailOpen(false);
    setActiveTab(nextTab);
    if (typeof window !== 'undefined' && pushHistory) {
      const nextHash = `#vp-tab=${nextTab}`;
      if (window.location.hash !== nextHash) {
        window.history.pushState({ vpTab: nextTab }, '', nextHash);
      }
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    function handlePopState() {
      if (receipt) {
        setReceipt(null);
        return;
      }
      if (pendingSecurityTx) {
        setPendingSecurityTx(null);
        return;
      }
      if (confirmTx) {
        setConfirmTx(null);
        return;
      }
      if (transferOpen) {
        setTransferOpen(false);
        return;
      }
      if (topUpOpen) {
        setTopUpOpen(false);
        return;
      }
      setHistoryDetailOpen(false);
      const hashTab = readTabFromHash();
      setActiveTab(hashTab);
    }

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [receipt, pendingSecurityTx, confirmTx, transferOpen, topUpOpen]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [wRes, tRes] = await Promise.all([
          api.get('/api/wallet/me'),
          api.get('/api/transactions'),
        ]);
        if (!active) return;
        const wData = wRes?.data;
        const tItems = tRes?.data?.items;
        if (wData && typeof wData.balance === 'number' && Array.isArray(tItems) && tItems.length > 0) {
          setDemoState((prev) => {
            const next = {
              ...prev,
              wallet: { ...prev.wallet, ...wData },
              transactions: tItems,
            };
            saveDemoState(next);
            return next;
          });
        }
      } catch {
        // Mode demo lokal tetap aktif sebagai fallback utama
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleConfirmTopUp(val) {
    const amount = Number(val || 0);
    if (amount <= 0) {
      showToast('Nominal Top-Up tidak valid.');
      return;
    }

    const key = createIdempotencyKey();
    if (inFlightKeysRef.current.has(key)) return;
    inFlightKeysRef.current.add(key);
    setSubmittingTx(true);

    try {
      try {
        await api.post(
          '/api/transactions/send',
          {
            amount,
            type: 'TOP_UP',
            recipient: 'QRIS Top-Up',
            note: 'Top-Up Saldo',
          },
          { headers: { 'Idempotency-Key': key } }
        );
      } catch {
        // Fallback ke ledger lokal
      }

      const res = applyDemoTransaction(demoState, {
        amount,
        type: 'TOP_UP',
        recipient: 'QRIS Top-Up',
        note: 'Top-Up Saldo',
        authMethod: 'qris',
      });

      if (res.ok) {
        setDemoState(res.state);
        showToast(`Top-Up ${formatIDR(amount)} berhasil`);
      } else {
        showToast(res.message);
      }
    } finally {
      inFlightKeysRef.current.delete(key);
      setSubmittingTx(false);
    }
  }

  function handleRequestSecurity(tx) {
    const numericAmount = Number(tx?.amount || 0);
    if (numericAmount <= 0) {
      showToast('Nominal transaksi tidak valid.');
      return;
    }
    if (Number(wallet.balance || 0) < numericAmount) {
      showToast('Saldo tidak mencukupi.');
      return;
    }
    setConfirmTx({
      idempotencyKey: createIdempotencyKey(),
      recipient: tx.recipient,
      amount: numericAmount,
      baseAmount: Number(tx.baseAmount ?? numericAmount),
      adminFee: Number(tx.adminFee ?? 0),
      note: tx.note || 'Transaksi Keluar',
      source: tx.source || 'payments',
    });
  }

  function handleProceedToPin(draftTx) {
    setConfirmTx(null);
    setPendingSecurityTx(draftTx);
  }

  async function handleSecurityVerified(tx, authMethod) {
    setPendingSecurityTx(null);

    if (tx?.isUnlock) {
      setUnlockPromptOpen(false);
      showToast('Sesi VersePay dibuka kembali');
      return;
    }

    const key = tx?.idempotencyKey || createIdempotencyKey();
    if (inFlightKeysRef.current.has(key)) {
      showToast('Transaksi sedang diproses...');
      return;
    }
    inFlightKeysRef.current.add(key);
    setSubmittingTx(true);

    try {
      let apiTxId = '';
      try {
        const apiRes = await api.post(
          '/api/transactions/send',
          {
            amount: -Math.abs(Number(tx.amount)),
            adminFee: Number(tx.adminFee || 0),
            recipient: tx.recipient,
            note: tx.note,
            authMethod,
          },
          { headers: { 'Idempotency-Key': key } }
        );
        apiTxId = apiRes?.data?.transaction?.id || '';
      } catch {
        // Fallback ke ledger lokal
      }

      const res = applyDemoTransaction(demoState, {
        amount: -Math.abs(Number(tx.amount)),
        adminFee: Number(tx.adminFee || 0),
        recipient: tx.recipient,
        note: tx.note,
        category: tx.source,
        authMethod,
      });

      if (!res.ok) {
        showToast(res.message);
        return;
      }

      setDemoState(res.state);
      showToast(`${tx.note} ke ${tx.recipient} berhasil`);
      setReceipt({
        id: apiTxId || res.transaction.id,
        recipient: tx.recipient,
        amount: Number(tx.amount),
        adminFee: Number(tx.adminFee || 0),
        note: tx.note,
        authMethod,
        createdAt: res.transaction.createdAt,
      });
    } finally {
      inFlightKeysRef.current.delete(key);
      setSubmittingTx(false);
    }
  }

  async function handleGenerateQr(amount) {
    const val = Number(amount || 0);
    const nextPayload = val > 0
      ? `VERSEPAY|${wallet.walletId}|DYNAMIC|${val}`
      : `VERSEPAY|${wallet.walletId}|STATIC`;

    try {
      await api.post('/api/wallet/qr', { amount: val });
    } catch {
      // Fallback lokal
    }

    setDemoState((prev) => {
      const next = {
        ...prev,
        wallet: {
          ...prev.wallet,
          qrPayload: nextPayload,
          qrAmount: val,
        },
      };
      saveDemoState(next);
      return next;
    });
    showToast(val > 0 ? `QRIS dinamis ${formatIDR(val)} diperbarui` : 'QRIS statis diperbarui');
  }

  function handleScanPay(payload) {
    handleRequestSecurity({
      recipient: payload,
      amount: 15000,
      baseAmount: 15000,
      adminFee: 0,
      note: 'Pembayaran QRIS',
      source: 'qris',
    });
  }

  function updateDemoField(updater) {
    setDemoState((prev) => {
      const next = updater(prev);
      saveDemoState(next);
      return next;
    });
  }

  const toastNode = notice ? (
    <div className="lg-toast-wrap" role="status" aria-live="polite">
      <button type="button" className="lg-toast" onClick={() => setNotice('')}>
        {notice}
      </button>
    </div>
  ) : null;

  if (!demoState.loggedIn) {
    return (
      <div className="lg-app lg-app--auth">
        {toastNode}
        <div className="lg-container">
          <LandingAuthView
            wallet={wallet}
            savedPin={demoState.pin}
            registeredPhones={demoState.registeredPhones}
            onCompleteAuth={({ mode, phone, pin }) => {
              updateDemoField((prev) => {
                const phones = Array.from(new Set([...(prev.registeredPhones || []), phone]));
                return {
                  ...prev,
                  loggedIn: true,
                  pin,
                  registeredPhones: phones,
                  wallet: {
                    ...prev.wallet,
                    phone,
                    owner: mode === 'register' ? `Pengguna ${phone.slice(-4)}` : prev.wallet.owner,
                  },
                };
              });
              navigateTab('home');
              showToast(mode === 'register' ? 'Akun VersePay berhasil didaftarkan' : 'Login VersePay berhasil');
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="lg-app">
      {toastNode}
      <div className="lg-container">
        {activeTab === 'home' && (
          <div key="home" className="lg-view-enter">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>VersePay</div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{wallet.owner}</div>
              </div>
              <span className="lg-btn-secondary" style={{ padding: '6px 12px', fontSize: 12 }}>
                Demo Aktif
              </span>
            </div>

            <section className="lg-balance-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, opacity: 0.88 }}>
                <span>Saldo • {wallet.walletId}</span>
                <button
                  type="button"
                  onClick={() => setShowBalance((v) => !v)}
                  style={{
                    background: 'rgba(255,255,255,0.18)',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.28)',
                    borderRadius: 999,
                    padding: '3px 10px',
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  {showBalance ? 'Sembunyikan' : 'Tampilkan'}
                </button>
              </div>
              <div style={{ fontSize: 30, fontWeight: 800, marginTop: 8 }}>
                <RollingBalanceCounter
                  value={wallet.balance}
                  visible={showBalance}
                  hiddenText="Rp •••••••"
                />
              </div>

              <div className="lg-balance-actions">
                <button
                  type="button"
                  className="lg-quick-btn"
                  disabled={submittingTx}
                  onClick={() => setTopUpOpen(true)}
                >
                  Top-Up
                </button>
                <button
                  type="button"
                  className="lg-quick-btn"
                  disabled={submittingTx}
                  onClick={() => setTransferOpen(true)}
                >
                  Transfer
                </button>
              </div>
            </section>

            <section className="lg-surface">
              <div className="lg-section-head">
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Layanan Populer</div>
                <button
                  type="button"
                  className="lg-link-btn"
                  onClick={() => {
                    setPaymentSeed(null);
                    navigateTab('payments');
                  }}
                >
                  Lihat Semua ›
                </button>
              </div>
              <div className="lg-service-grid">
                {HOME_SHORTCUTS.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    className="lg-service-item"
                    onClick={() => {
                      setPaymentSeed(`ppob:${svc.id}`);
                      navigateTab('payments');
                    }}
                  >
                    <div className="lg-service-icon">{svc.badge}</div>
                    <span>{svc.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="lg-surface">
              <div className="lg-section-head">
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Transaksi Terakhir</div>
                <button type="button" className="lg-link-btn" onClick={() => navigateTab('history')}>
                  Riwayat ›
                </button>
              </div>
              {transactions.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--lg-muted)' }}>Belum ada transaksi.</div>
              ) : (
                transactions.slice(0, 4).map((tx) => (
                  <div
                    key={tx.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '10px 0',
                      borderBottom: '1px solid var(--lg-hairline)',
                      fontSize: 14,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{tx.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>{tx.counterparty}</div>
                    </div>
                    <div style={{ fontWeight: 700, color: tx.amount >= 0 ? 'var(--lg-teal)' : 'var(--lg-text)' }}>
                      {tx.amount >= 0 ? `+${formatIDR(tx.amount)}` : `-${formatIDR(Math.abs(tx.amount))}`}
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        )}

        {activeTab === 'history' && (
          <div key="history" className="lg-view-enter">
            <HistoryView
              transactions={transactions}
              onRepeatTransaction={handleRequestSecurity}
              onDetailVisibilityChange={setHistoryDetailOpen}
              onNotice={showToast}
            />
          </div>
        )}

        {activeTab === 'qris' && (
          <div key="qris" className="lg-view-enter">
            <QrisView wallet={wallet} onGenerateQr={handleGenerateQr} onScanPay={handleScanPay} />
          </div>
        )}

        {activeTab === 'payments' && (
          <PaymentsView initialService={paymentSeed} onPayService={handleRequestSecurity} />
        )}

        {activeTab === 'profile' && (
          <div key="profile" className="lg-view-enter">
            <ProfileView
              wallet={wallet}
              pin={demoState.pin}
              biometricEnabled={demoState.biometricEnabled}
              notificationsEnabled={demoState.notificationsEnabled}
              language={demoState.language}
              onUpdateProfile={({ owner, phone }) => {
                updateDemoField((prev) => ({
                  ...prev,
                  wallet: { ...prev.wallet, owner, phone },
                }));
                showToast('Profil & KYC diperbarui');
              }}
              onChangePin={(nextPin) => {
                updateDemoField((prev) => ({ ...prev, pin: nextPin }));
                showToast('PIN transaksi berhasil diubah');
              }}
              onToggleBiometric={(val) => {
                updateDemoField((prev) => ({ ...prev, biometricEnabled: val }));
              }}
              onToggleNotifications={(val) => {
                updateDemoField((prev) => ({ ...prev, notificationsEnabled: val }));
              }}
              onChangeLanguage={(lang) => {
                updateDemoField((prev) => ({ ...prev, language: lang }));
                showToast(lang === 'en' ? 'Language set to English' : 'Bahasa Indonesia aktif');
              }}
              onLogout={() => {
                setHistoryDetailOpen(false);
                setTopUpOpen(false);
                setTransferOpen(false);
                setConfirmTx(null);
                setPendingSecurityTx(null);
                setReceipt(null);
                updateDemoField((prev) => ({ ...prev, loggedIn: false }));
                showToast('Anda telah logout dari VersePay');
              }}
              onNotice={showToast}
            />
          </div>
        )}
      </div>

      <TopUpModal
        open={topUpOpen}
        walletId={wallet.walletId}
        onClose={() => setTopUpOpen(false)}
        onConfirmPaid={handleConfirmTopUp}
      />

      <TransferModal
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        onRequestSecurity={handleRequestSecurity}
      />

      <ConfirmTxModal
        open={Boolean(confirmTx)}
        draftTx={confirmTx}
        currentBalance={wallet.balance}
        submitting={submittingTx}
        onClose={() => setConfirmTx(null)}
        onConfirm={handleProceedToPin}
      />

      <SecurityPinModal
        open={Boolean(pendingSecurityTx) || unlockPromptOpen}
        pendingTx={
          pendingSecurityTx ||
          (unlockPromptOpen
            ? {
                isUnlock: true,
                recipient: wallet.owner,
                amount: 0,
                note: 'Buka Kunci Aplikasi',
              }
            : null)
        }
        expectedPin={demoState.pin}
        biometricEnabled={demoState.biometricEnabled}
        onClose={() => {
          if (unlockPromptOpen) {
            setUnlockPromptOpen(false);
            updateDemoField((prev) => ({ ...prev, loggedIn: false }));
            showToast('Sesi dikunci. Silakan login kembali.');
          } else {
            setPendingSecurityTx(null);
          }
        }}
        onVerified={handleSecurityVerified}
      />

      <ReceiptModal
        receipt={receipt}
        onClose={() => setReceipt(null)}
        onViewHistory={() => navigateTab('history')}
        onRepeat={handleRequestSecurity}
        onNotice={showToast}
      />

      {!hasOverlayOpen && <LiquidGlassNav activeTab={activeTab} onChange={navigateTab} />}
    </div>
  );
}
