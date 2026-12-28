import React, { useEffect, useState } from 'react';
import api from './api/axios';
import { resetDemoState } from './api/demoMode';
import LiquidGlassNav from './components/LiquidGlassNav';

function formatIDR(amount = 0) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [authed, setAuthed] = useState(true);
  const [authMode, setAuthMode] = useState('login');
  const [phone, setPhone] = useState('+6281234567890');
  const [name, setName] = useState('Pengguna VersePay');
  const [showBalance, setShowBalance] = useState(true);
  const [wallet, setWallet] = useState({ walletId: 'VP-8820-9012', balance: 100000, qrPayload: '' });
  const [transactions, setTransactions] = useState([]);
  const [recipient, setRecipient] = useState('Budi Demo');
  const [amount, setAmount] = useState('25000');
  const [qrAmount, setQrAmount] = useState('');
  const [notice, setNotice] = useState('');

  async function refreshState() {
    const [wRes, tRes] = await Promise.all([
      api.get('/api/wallet/me'),
      api.get('/api/transactions'),
    ]);
    setWallet(wRes.data);
    setTransactions(tRes.data.items || []);
  }

  useEffect(() => {
    refreshState();
  }, []);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
    await api.post(endpoint, { phone, name });
    setAuthed(true);
    setNotice(authMode === 'register' ? 'Registrasi demo berhasil' : 'Login demo berhasil');
    await refreshState();
  }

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

  async function handleTransfer(e) {
    e.preventDefault();
    const res = await api.post('/api/transactions/send', {
      amount: Number(amount),
      recipient,
      note: `Transfer ke ${recipient}`,
    });
    if (res.data?.message) {
      setNotice(res.data.message);
      return;
    }
    setNotice(`Transfer ${formatIDR(Number(amount))} ke ${recipient} berhasil`);
    await refreshState();
  }

  async function handleGenerateQR(e) {
    e.preventDefault();
    const res = await api.post('/api/wallet/qr', { amount: Number(qrAmount || 0) });
    setWallet((prev) => ({ ...prev, qrPayload: res.data.qrString }));
    setNotice('QRIS demo diperbarui');
  }

  if (!authed) {
    return (
      <div className="lg-app">
        <form onSubmit={handleAuthSubmit} className="lg-container">
          <div className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 22, fontWeight: 800 }}>VersePay</div>
            <div style={{ fontSize: 13, color: 'var(--lg-muted)' }}>
              {authMode === 'register' ? 'Daftar akun demo (+62)' : 'Masuk ke akun demo'}
            </div>
            {authMode === 'register' && (
              <input className="lg-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama lengkap" />
            )}
            <input className="lg-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+628..." />
            <button type="submit" className="lg-btn-primary">
              {authMode === 'register' ? 'Daftar & Masuk' : 'Masuk'}
            </button>
            <button
              type="button"
              className="lg-btn-secondary"
              onClick={() => setAuthMode((m) => (m === 'login' ? 'register' : 'login'))}
            >
              {authMode === 'login' ? 'Belum punya akun? Register' : 'Sudah punya akun? Login'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="lg-app">
      <div className="lg-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>VersePay Demo</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{wallet.owner || name}</div>
          </div>
          <button type="button" className="lg-btn-secondary" onClick={() => setAuthed(false)}>
            Auth
          </button>
        </div>

        <section className="lg-balance-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, opacity: 0.85 }}>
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
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>
            {showBalance ? formatIDR(wallet.balance) : 'Rp •••••••'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginTop: 14 }}>
            <button type="button" className="lg-btn-secondary" onClick={() => handleTopUp(50000)}>
              Top-Up
            </button>
            <button type="button" className="lg-btn-secondary" onClick={() => setActiveTab('payments')}>
              Transfer
            </button>
            <button type="button" className="lg-btn-secondary" onClick={() => setActiveTab('qris')}>
              QRIS
            </button>
            <button type="button" className="lg-btn-secondary" onClick={() => setActiveTab('history')}>
              Riwayat
            </button>
          </div>
        </section>

        {notice && <div className="lg-surface" style={{ fontSize: 13, padding: '12px 14px' }}>{notice}</div>}

        {activeTab === 'home' && (
          <section className="lg-surface">
            <div style={{ fontWeight: 700, marginBottom: 10 }}>Transaksi Terakhir</div>
            {transactions.slice(0, 5).map((tx) => (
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
                <div style={{ fontWeight: 700, color: tx.amount >= 0 ? '#0d9488' : '#0f172a' }}>
                  {tx.amount >= 0 ? `+${formatIDR(tx.amount)}` : `-${formatIDR(Math.abs(tx.amount))}`}
                </div>
              </div>
            ))}
          </section>
        )}

        {activeTab === 'history' && (
          <section className="lg-surface">
            <div style={{ fontWeight: 700, marginBottom: 10 }}>Semua Riwayat ({transactions.length})</div>
            {transactions.map((tx) => (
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
                  <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>{tx.type} • {tx.status}</div>
                </div>
                <div style={{ fontWeight: 700 }}>
                  {tx.amount >= 0 ? `+${formatIDR(tx.amount)}` : `-${formatIDR(Math.abs(tx.amount))}`}
                </div>
              </div>
            ))}
          </section>
        )}

        {activeTab === 'qris' && (
          <form onSubmit={handleGenerateQR} className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 700 }}>QRIS VersePay (Demo)</div>
            <input
              className="lg-input"
              type="number"
              value={qrAmount}
              onChange={(e) => setQrAmount(e.target.value)}
              placeholder="Nominal dinamis (opsional, mis. 20000)"
            />
            <button type="submit" className="lg-btn-primary">Generate QRIS</button>
            <div style={{ fontSize: 12, wordBreak: 'break-all', color: 'var(--lg-muted)' }}>
              {wallet.qrPayload || `VERSEPAY|${wallet.walletId}|STATIC`}
            </div>
          </form>
        )}

        {activeTab === 'payments' && (
          <form onSubmit={handleTransfer} className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 700 }}>Transfer & Payments</div>
            <input className="lg-input" value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="Penerima" />
            <input className="lg-input" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Nominal (IDR)" />
            <button type="submit" className="lg-btn-primary">Kirim Transfer Demo</button>
          </form>
        )}

        {activeTab === 'profile' && (
          <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 700 }}>Profil & Demo Control</div>
            <div style={{ fontSize: 13, color: 'var(--lg-muted)' }}>No. HP: {wallet.phone || phone}</div>
            <button
              type="button"
              className="lg-btn-secondary"
              onClick={async () => {
                resetDemoState();
                setNotice('Saldo & riwayat direset ke Rp100.000');
                await refreshState();
              }}
            >
              Reset Demo ke Rp100.000
            </button>
          </section>
        )}
      </div>

      <LiquidGlassNav activeTab={activeTab} onChange={setActiveTab} />
    </div>
  );
}
