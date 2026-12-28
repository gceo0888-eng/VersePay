import React, { useEffect, useState } from 'react';
import api from './api/axios';
import LiquidGlassNav from './components/LiquidGlassNav';
import ProfileView from './components/ProfileView';
import PaymentsView from './components/PaymentsView';
import QrisView from './components/QrisView';
import HistoryView from './components/HistoryView';
import TopUpModal from './components/TopUpModal';
import TransferModal from './components/TransferModal';
import RollingBalanceCounter from './components/RollingBalanceCounter';
import SecurityPinModal from './components/SecurityPinModal';
import ReceiptModal from './components/ReceiptModal';
import { formatIDR } from './utils/versePayFormat';

const HOME_SHORTCUTS = [
  { id: 'pulsa', label: 'Pulsa', badge: 'TEL', tab: 'payments' },
  { id: 'pln', label: 'Token PLN', badge: '⚡', tab: 'payments' },
  { id: 'dana', label: 'DANA', badge: 'DN', tab: 'payments' },
  { id: 'gopay', label: 'GoPay', badge: 'GP', tab: 'payments' },
  { id: 'ff', label: 'Free Fire', badge: 'FF', tab: 'payments' },
  { id: 'data', label: 'Paket Data', badge: '5G', tab: 'payments' },
  { id: 'internet', label: 'Internet', badge: 'NET', tab: 'payments' },
  { id: 'pdam', label: 'Air PDAM', badge: 'H2O', tab: 'payments' },
];

function clearDemoStorageFallback() {
  try {
    Object.keys(localStorage).forEach((key) => {
      if (key.toLowerCase().includes('versepay') || key.toLowerCase().includes('demo')) {
        localStorage.removeItem(key);
      }
    });
  } catch {
    // Abaikan jika storage dibatasi
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [paymentSeed, setPaymentSeed] = useState(null);
  const [showBalance, setShowBalance] = useState(true);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [pendingSecurityTx, setPendingSecurityTx] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [wallet, setWallet] = useState({
    walletId: 'VP-8820-9012',
    balance: 100000,
    qrPayload: '',
    owner: 'Pengguna VersePay',
    phone: '+6281234567890',
  });
  const [transactions, setTransactions] = useState([]);
  const [notice, setNotice] = useState('');

  async function refreshState() {
    try {
      const [wRes, tRes] = await Promise.all([
        api.get('/api/wallet/me'),
        api.get('/api/transactions'),
      ]);
      const wData = wRes?.data ?? {};
      const tData = tRes?.data ?? {};
      setWallet((prev) => ({
        walletId: wData.walletId ?? prev.walletId,
        balance: typeof wData.balance === 'number' ? wData.balance : prev.balance,
        qrPayload: wData.qrPayload ?? prev.qrPayload,
        owner: wData.owner ?? prev.owner,
        phone: wData.phone ?? prev.phone,
      }));
      setTransactions(Array.isArray(tData.items) ? tData.items : []);
    } catch {
      setNotice('Gagal memuat data demo');
    }
  }

  useEffect(() => {
    refreshState();
  }, []);

  async function handleConfirmTopUp(val) {
    await api.post('/api/transactions/send', {
      amount: Number(val),
      type: 'TOP_UP',
      recipient: 'QRIS Top-Up',
      note: 'Top-Up Saldo',
    });
    setNotice(`Top-Up ${formatIDR(val)} berhasil`);
    await refreshState();
  }

  function handleRequestSecurity(tx) {
    const numericAmount = Number(tx?.amount || 0);
    if (numericAmount <= 0) {
      setNotice('Nominal transaksi tidak valid');
      return;
    }
    if (wallet.balance < numericAmount) {
      setNotice('Saldo tidak mencukupi');
      return;
    }
    setPendingSecurityTx({
      recipient: tx.recipient,
      amount: numericAmount,
      baseAmount: Number(tx.baseAmount ?? numericAmount),
      adminFee: Number(tx.adminFee ?? 0),
      note: tx.note || 'Transaksi Keluar',
      source: tx.source || 'payments',
    });
  }

  async function handleSecurityVerified(tx, authMethod) {
    setPendingSecurityTx(null);
    const res = await api.post('/api/transactions/send', {
      amount: Number(tx.amount),
      adminFee: Number(tx.adminFee || 0),
      recipient: tx.recipient,
      note: tx.note,
      authMethod,
    });
    if (res?.data?.message) {
      setNotice(res.data.message);
      return;
    }

    await refreshState();
    setNotice(`${tx.note} ke ${tx.recipient} berhasil`);
    setReceipt({
      id: res?.data?.transaction?.id || `VP-${Date.now().toString().slice(-6)}`,
      recipient: tx.recipient,
      amount: Number(tx.amount),
      adminFee: Number(tx.adminFee || 0),
      note: tx.note,
      authMethod,
      createdAt: new Date().toISOString(),
    });
  }

  async function handleGenerateQr(amount) {
    const res = await api.post('/api/wallet/qr', { amount: Number(amount || 0) });
    setWallet((prev) => ({ ...prev, qrPayload: res?.data?.qrString ?? prev.qrPayload }));
    setNotice('QRIS diperbarui');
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

  async function handleResetDemo() {
    clearDemoStorageFallback();
    setNotice('Data demo lokal dibersihkan. Muat ulang halaman untuk nilai awal.');
    await refreshState();
  }

  return (
    <div className="lg-app">
      <div className="lg-container">
        {notice && (
          <div className="lg-surface lg-view-enter" style={{ fontSize: 13, padding: '11px 14px' }}>
            {notice}
          </div>
        )}

        {activeTab === 'home' && (
          <div key="home" className="lg-view-enter">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>VersePay</div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{wallet.owner || 'Pengguna VersePay'}</div>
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
                <button type="button" className="lg-quick-btn" onClick={() => setTopUpOpen(true)}>
                  Top-Up
                </button>
                <button type="button" className="lg-quick-btn" onClick={() => setTransferOpen(true)}>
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
                    setActiveTab('payments');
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
                      setActiveTab('payments');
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
                <button type="button" className="lg-link-btn" onClick={() => setActiveTab('history')}>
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
              onNotice={setNotice}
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
            <ProfileView wallet={wallet} onResetDemo={handleResetDemo} onNotice={setNotice} />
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

      <SecurityPinModal
        open={Boolean(pendingSecurityTx)}
        pendingTx={pendingSecurityTx}
        onClose={() => setPendingSecurityTx(null)}
        onVerified={handleSecurityVerified}
      />

      <ReceiptModal
        receipt={receipt}
        onClose={() => setReceipt(null)}
        onViewHistory={() => setActiveTab('history')}
        onRepeat={handleRequestSecurity}
        onNotice={setNotice}
      />

      <LiquidGlassNav activeTab={activeTab} onChange={setActiveTab} />
    </div>
  );
}
