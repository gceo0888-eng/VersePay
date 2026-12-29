import React, { useState } from 'react';
import BalanceLimitCard from './BalanceLimitCard';
import { formatIDR } from '../utils/versePayFormat';

const QUICK_SERVICES = [
  { id: 'pulsa', label: 'Pulsa', tag: 'PL' },
  { id: 'data', label: 'Paket Data', tag: 'DT' },
  { id: 'pln', label: 'PLN', tag: 'LN' },
  { id: 'dana', label: 'DANA', tag: 'DN' },
  { id: 'gopay', label: 'GoPay', tag: 'GP' },
  { id: 'ff', label: 'Free Fire', tag: 'FF' },
  { id: 'internet', label: 'Internet', tag: 'NET' },
  { id: 'pdam', label: 'Air PDAM', tag: 'PD' },
];

export default function HomeView({
  wallet,
  transactions = [],
  onOpenTopUp,
  onOpenTransfer,
  onOpenService,
  onOpenHistory,
  onSelectTx,
}) {
  const [hidden, setHidden] = useState(false);
  const balance = Number(wallet?.balance || 0);

  return (
    <div className="lg-view-enter">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="lg-large-title">VersePay</h1>
          <p className="lg-subtitle">Halo, {wallet?.owner || 'Pengguna 3211'}</p>
        </div>
        <button
          type="button"
          className="lg-back-pill"
          onClick={() => setHidden((prev) => !prev)}
        >
          {hidden ? 'Tampilkan' : 'Sembunyikan'}
        </button>
      </div>

      <section className="lg-balance-card">
        <div style={{ fontSize: 12.5, opacity: 0.9, fontWeight: 600 }}>
          Saldo Aktif • {wallet?.walletId || 'VP-8820-9012'}
        </div>
        <div className="lg-balance-amount">
          {hidden ? 'Rp •••••••' : formatIDR(balance)}
        </div>
        <div className="lg-balance-actions">
          <button type="button" className="lg-quick-btn" onClick={onOpenTopUp}>
            + Top Up QRIS
          </button>
          <button type="button" className="lg-quick-btn" onClick={onOpenTransfer}>
            Kirim Saldo
          </button>
        </div>
      </section>

      <BalanceLimitCard balance={balance} />

      <section className="lg-surface">
        <div className="lg-section-head">
          <strong style={{ fontSize: 15 }}>Layanan Populer</strong>
          <button type="button" className="lg-link-btn" onClick={() => onOpenService?.('all')}>
            Semua
          </button>
        </div>
        <div className="lg-service-grid">
          {QUICK_SERVICES.map((svc) => (
            <button
              key={svc.id}
              type="button"
              className="lg-service-item"
              onClick={() => onOpenService?.(svc.id)}
            >
              <span className="lg-service-icon">{svc.tag}</span>
              <span>{svc.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="lg-surface">
        <div className="lg-section-head">
          <strong style={{ fontSize: 15 }}>Aktivitas Terakhir</strong>
          <button type="button" className="lg-link-btn" onClick={onOpenHistory}>
            Riwayat
          </button>
        </div>
        {transactions.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--lg-muted)' }}>Belum ada transaksi.</div>
        ) : (
          <div className="lg-inset-list">
            {transactions.slice(0, 3).map((tx) => {
              const isCredit = Number(tx.amount) >= 0;
              return (
                <button
                  key={tx.id}
                  type="button"
                  className="lg-row"
                  onClick={() => onSelectTx?.(tx)}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{tx.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>{tx.counterparty}</div>
                  </div>
                  <strong style={{ color: isCredit ? 'var(--lg-teal)' : 'var(--lg-text)' }}>
                    {isCredit ? `+${formatIDR(Math.abs(tx.amount))}` : `-${formatIDR(Math.abs(tx.amount))}`}
                  </strong>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
