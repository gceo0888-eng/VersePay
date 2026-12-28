import React, { useEffect, useState } from 'react';
import api from './api/axios';
import LiquidGlassNav from './components/LiquidGlassNav';
import ProfileView from './components/ProfileView';
import PaymentsView from './components/PaymentsView';
import QrisView from './components/QrisView';
import HistoryView from './components/HistoryView';

function formatIDR(amount = 0) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

const HOME_SERVICES = [
  { id: 'pulsa', label: 'Pulsa', badge: '5G' },
  { id: 'pln', label: 'PLN', badge: '⚡' },
  { id: 'split', label: 'Split Bill', badge: '÷' },
  { id: 'vault', label: 'Tabungan', badge: '%' },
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
  const [showBalance, setShowBalance] = useState(true);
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

  async function handleTopUp(val = 50000) {
    await api.post('/api/transactions/send', {
      amount: Number(val),
      type: 'TOP_UP',
      recipient: 'VersePay Top-Up',
      note: 'Top-Up Instan Demo',
    });
    setNotice(`Saldo bertambah ${formatIDR(val)}`);
    await refreshState();
  }

  async function handleSendTransfer({ recipient, amount, note }) {
    const res = await api.post('/api/transactions/send', {
      amount: Number(amount),
      recipient,
      note,
    });
    if (res?.data?.message) {
      setNotice(res.data.message);
      return;
    }
    setNotice(`${note} ke ${recipient} berhasil`);
    await refreshState();
    setActiveTab('history');
  }

  async function handleGenerateQr(amount) {
    const res = await api.post('/api/wallet/qr', { amount: Number(amount || 0) });
    setWallet((prev) => ({ ...prev, qrPayload: res?.data?.qrString ?? prev.qrPayload }));
    setNotice('QRIS diperbarui');
  }

  async function handleScanPay(payload) {
    await handleSendTransfer({
      recipient: payload,
      amount: 15000,
      note: 'Pembayaran QRIS',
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
          <div className="lg-surface" style={{ fontSize: 13, padding: '11px 14px' }}>
            {notice}
          </div>
        )}

        {activeTab === 'home' && (
          <>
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
                {showBalance ? formatIDR(wallet.balance) : 'Rp •••••••'}
              </div>

              <div className="lg-balance-actions">
                <button type="button" className="lg-quick-btn" onClick={() => handleTopUp(50000)}>
                  + Top-Up Rp 50 rb
                </button>
                <button type="button" className="lg-quick-btn" onClick={() => setActiveTab('payments')}>
                  Transfer
                </button>
              </div>
            </section>

            <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>Layanan Cepat</div>
              <div className="lg-service-grid">
                {HOME_SERVICES.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    className="lg-service-item"
                    onClick={() => setActiveTab('payments')}
                  >
                    <div className="lg-service-icon">{svc.badge}</div>
                    <span>{svc.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="lg-surface">
              <div style={{ fontWeight: 700, marginBottom: 8 }}>Transaksi Terakhir</div>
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
          </>
        )}

        {activeTab === 'history' && <HistoryView transactions={transactions} />}

        {activeTab === 'qris' && (
          <QrisView
            wallet={wallet}
            onGenerateQr={handleGenerateQr}
            onScanPay={handleScanPay}
          />
        )}

        {activeTab === 'payments' && (
          <PaymentsView
            onSendTransfer={handleSendTransfer}
            onPayBill={handleSendTransfer}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            wallet={wallet}
            onResetDemo={handleResetDemo}
            onNotice={setNotice}
          />
        )}
      </div>

      <LiquidGlassNav activeTab={activeTab} onChange={setActiveTab} />
    </div>
  );
}
