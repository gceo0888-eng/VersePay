import React, { useEffect, useRef, useState } from 'react';
import api from './api/axios';
import LiquidGlassNav from './components/LiquidGlassNav';
import HomeView from './components/HomeView';
import ProfileView from './components/ProfileView';
import PaymentsView from './components/PaymentsView';
import QrisView from './components/QrisView';
import HistoryView from './components/HistoryView';
import TopUpModal from './components/TopUpModal';
import TransferModal from './components/TransferModal';
import ConfirmTxModal from './components/ConfirmTxModal';
import SecurityPinModal from './components/SecurityPinModal';
import ReceiptModal from './components/ReceiptModal';
import LandingAuthView from './components/LandingAuthView';
import { formatIDR } from './utils/versePayFormat';
import { validateTopUpAmount } from './utils/walletLimits';
import { applyDemoTransaction, loadDemoState, saveDemoState } from './utils/demoLedger';

const HIDE_BALANCE_KEY = 'versepay_hide_balance_v1';

function readTabFromHash() {
  if (typeof window === 'undefined') return 'home';
  const match = window.location.hash.match(/vp-tab=(home|history|qris|payments|profile)/);
  return match ? match[1] : 'home';
}

function readInitialHideBalance() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(HIDE_BALANCE_KEY) === '1';
  } catch {
    return false;
  }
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
  const [hideBalance, setHideBalance] = useState(() => readInitialHideBalance());
  const [paymentSeed, setPaymentSeed] = useState(null);
  const [selectedHistoryTx, setSelectedHistoryTx] = useState(null);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [confirmTx, setConfirmTx] = useState(null);
  const [pendingSecurityTx, setPendingSecurityTx] = useState(null);
  const [historyDetailOpen, setHistoryDetailOpen] = useState(false);
  const [paymentsSubOpen, setPaymentsSubOpen] = useState(false);
  const [domModalOpen, setDomModalOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [notice, setNotice] = useState('');
  const [submittingTx, setSubmittingTx] = useState(false);

  const toastTimerRef = useRef(null);
  const inFlightKeysRef = useRef(new Set());
  const wallet = demoState.wallet;
  const transactions = demoState.transactions;

  const hasModalOpen =
    topUpOpen ||
    transferOpen ||
    Boolean(confirmTx) ||
    Boolean(pendingSecurityTx) ||
    Boolean(receipt) ||
    domModalOpen;
  const hideNav = !demoState.loggedIn || hasModalOpen || historyDetailOpen || paymentsSubOpen;

  function showToast(message) {
    if (!message) return;
    setNotice(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setNotice(''), 2800);
  }

  function handleToggleHideBalance(nextValue) {
    setHideBalance((prev) => {
      const resolved = typeof nextValue === 'boolean' ? nextValue : !prev;
      try {
        window.localStorage.setItem(HIDE_BALANCE_KEY, resolved ? '1' : '0');
      } catch {}
      return resolved;
    });
  }

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const checkDomOverlays = () => {
      setDomModalOpen(
        Boolean(document.querySelector('[role="dialog"], .lg-sheet-backdrop, .lg-modal-backdrop'))
      );
    };
    checkDomOverlays();
    const observer = new MutationObserver(checkDomOverlays);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'open', 'aria-modal'],
    });
    return () => observer.disconnect();
  }, [activeTab, demoState.loggedIn]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.documentElement.classList.toggle('vp-overlay-open', hideNav);
    document.body.classList.toggle('vp-hide-nav', hideNav);
    return () => {
      document.documentElement.classList.remove('vp-overlay-open');
      document.body.classList.remove('vp-hide-nav');
    };
  }, [hideNav]);

  function navigateTab(nextTab, { pushHistory = true } = {}) {
    setTransferOpen(false);
    setHistoryDetailOpen(false);
    setPaymentsSubOpen(false);
    if (nextTab !== 'history') setSelectedHistoryTx(null);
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
    const onPopState = () => {
      setTransferOpen(false);
      setHistoryDetailOpen(false);
      setPaymentsSubOpen(false);
      setActiveTab(readTabFromHash());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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
            const next = { ...prev, wallet: { ...prev.wallet, ...wData }, transactions: tItems };
            saveDemoState(next);
            return next;
          });
        }
      } catch {}
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleConfirmTopUp(val) {
    const amount = Number(val || 0);
    const limitCheck = validateTopUpAmount(wallet.balance, amount);
    if (!limitCheck.ok) return showToast(limitCheck.message);

    const key = createIdempotencyKey();
    if (inFlightKeysRef.current.has(key)) return;
    inFlightKeysRef.current.add(key);
    setSubmittingTx(true);

    try {
      try {
        await api.post(
          '/api/transactions/send',
          { amount, type: 'TOP_UP', recipient: 'QRIS Top-Up', note: 'Top-Up Saldo' },
          { headers: { 'Idempotency-Key': key } }
        );
      } catch {}
      const res = applyDemoTransaction(demoState, {
        amount,
        type: 'TOP_UP',
        recipient: 'QRIS Top-Up',
        note: 'Top-Up Saldo',
        authMethod: 'qris',
      });
      if (res.ok) {
        setDemoState(res.state);
        setTopUpOpen(false);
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
    if (numericAmount <= 0) return showToast('Nominal transaksi tidak valid.');
    if (Number(wallet.balance || 0) < numericAmount) return showToast('Saldo tidak mencukupi.');
    setTransferOpen(false);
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
    const key = tx?.idempotencyKey || createIdempotencyKey();
    if (inFlightKeysRef.current.has(key)) return showToast('Transaksi sedang diproses...');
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
      } catch {}

      const res = applyDemoTransaction(demoState, {
        amount: -Math.abs(Number(tx.amount)),
        adminFee: Number(tx.adminFee || 0),
        recipient: tx.recipient,
        note: tx.note,
        category: tx.source,
        authMethod,
      });
      if (!res.ok) return showToast(res.message);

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
    const nextPayload =
      val > 0 ? `VERSEPAY|${wallet.walletId}|DYNAMIC|${val}` : `VERSEPAY|${wallet.walletId}|STATIC`;
    try {
      await api.post('/api/wallet/qr', { amount: val });
    } catch {}
    setDemoState((prev) => {
      const next = { ...prev, wallet: { ...prev.wallet, qrPayload: nextPayload, qrAmount: val } };
      saveDemoState(next);
      return next;
    });
    showToast(val > 0 ? `QRIS dinamis ${formatIDR(val)} diperbarui` : 'QRIS statis diperbarui');
  }

  function handleScanPay(payload, amount = 15000) {
    const numericAmount = Number(amount || 15000);
    handleRequestSecurity({
      recipient: payload,
      amount: numericAmount,
      baseAmount: numericAmount,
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
    <div className="lg-toast-wrap" role="status">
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
              updateDemoField((prev) => ({
                ...prev,
                loggedIn: true,
                pin,
                registeredPhones: Array.from(new Set([...(prev.registeredPhones || []), phone])),
                wallet: {
                  ...prev.wallet,
                  phone,
                  owner: mode === 'register' ? `Pengguna ${phone.slice(-4)}` : prev.wallet.owner,
                },
              }));
              navigateTab('home');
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
          <HomeView
            wallet={wallet}
            transactions={transactions}
            hideBalance={hideBalance}
            onToggleHideBalance={handleToggleHideBalance}
            onOpenTopUp={() => setTopUpOpen(true)}
            onOpenSend={() => setTransferOpen(true)}
            onOpenQris={() => navigateTab('qris')}
            onSendTransfer={handleRequestSecurity}
            onOpenService={(svcId) => {
              setPaymentSeed(
                svcId === 'all' || svcId === 'ppob'
                  ? null
                  : svcId === 'dana' || svcId === 'gopay'
                    ? `ewallet:${svcId}`
                    : svcId === 'game'
                      ? 'game:ff'
                      : `ppob:${svcId}`
              );
              setPaymentsSubOpen(true);
              navigateTab('payments');
            }}
            onOpenHistory={() => {
              setSelectedHistoryTx(null);
              navigateTab('history');
            }}
            onOpenTxDetail={(tx) => {
              setSelectedHistoryTx(tx || null);
              navigateTab('history');
            }}
            onNotice={showToast}
          />
        )}
        {activeTab === 'history' && (
          <HistoryView
            transactions={transactions}
            initialTx={selectedHistoryTx}
            onClearInitialTx={() => setSelectedHistoryTx(null)}
            onRepeatTransaction={handleRequestSecurity}
            onDetailVisibilityChange={setHistoryDetailOpen}
            onNotice={showToast}
          />
        )}
        {activeTab === 'qris' && (
          <QrisView wallet={wallet} onGenerateQr={handleGenerateQr} onScanPay={handleScanPay} />
        )}
        {activeTab === 'payments' && (
          <PaymentsView
            initialService={paymentSeed}
            onPayService={handleRequestSecurity}
            onSubMenuChange={setPaymentsSubOpen}
          />
        )}
        {activeTab === 'profile' && (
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
              showToast('Profil diperbarui');
            }}
            onChangePin={(nextPin) => {
              updateDemoField((prev) => ({ ...prev, pin: nextPin }));
              showToast('PIN diubah');
            }}
            onToggleBiometric={(val) =>
              updateDemoField((prev) => ({ ...prev, biometricEnabled: val }))
            }
            onToggleNotifications={(val) =>
              updateDemoField((prev) => ({ ...prev, notificationsEnabled: val }))
            }
            onChangeLanguage={(lang) =>
              updateDemoField((prev) => ({ ...prev, language: lang }))
            }
            onLogout={() => updateDemoField((prev) => ({ ...prev, loggedIn: false }))}
            onNotice={showToast}
          />
        )}
      </div>

      <TopUpModal
        open={topUpOpen}
        balance={wallet.balance}
        walletId={wallet.walletId}
        onClose={() => setTopUpOpen(false)}
        onConfirm={handleConfirmTopUp}
        onConfirmPaid={handleConfirmTopUp}
      />
      <TransferModal
        open={transferOpen}
        fullScreen
        balance={wallet.balance}
        transactions={transactions}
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
        open={Boolean(pendingSecurityTx)}
        pendingTx={pendingSecurityTx}
        expectedPin={demoState.pin}
        biometricEnabled={demoState.biometricEnabled}
        onClose={() => setPendingSecurityTx(null)}
        onVerified={handleSecurityVerified}
      />
      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
      {!hideNav && <LiquidGlassNav activeTab={activeTab} onChange={navigateTab} />}
    </div>
  );
}
