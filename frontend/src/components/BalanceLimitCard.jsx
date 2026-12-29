import React from 'react';
import { formatIDR } from '../utils/versePayFormat';
import { getRemainingBalanceQuota, MAX_WALLET_BALANCE } from '../utils/walletLimits';

export default function BalanceLimitCard({ balance = 0 }) {
  const safeBalance = Math.max(0, Number(balance) || 0);
  const remaining = getRemainingBalanceQuota(safeBalance);
  const pct = Math.min(100, Math.round((safeBalance / MAX_WALLET_BALANCE) * 100));

  return (
    <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
        <span style={{ fontWeight: 700, color: 'var(--lg-muted)' }}>Batas Saldo Maksimal</span>
        <strong style={{ color: remaining === 0 ? '#dc2626' : 'var(--lg-blue)' }}>
          {formatIDR(safeBalance)} / {formatIDR(MAX_WALLET_BALANCE)}
        </strong>
      </div>

      <div
        style={{
          width: '100%',
          height: 8,
          borderRadius: 999,
          background: 'rgba(15, 23, 42, 0.08)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            borderRadius: 999,
            background:
              remaining === 0
                ? '#dc2626'
                : pct >= 80
                  ? '#f59e0b'
                  : 'linear-gradient(90deg, var(--lg-blue-deep), var(--lg-blue))',
            transition: 'width 0.22s ease',
          }}
        />
      </div>

      <div style={{ fontSize: 11.5, color: remaining === 0 ? '#dc2626' : 'var(--lg-muted)' }}>
        {remaining === 0
          ? 'Saldo sudah penuh. Keluarkan saldo atau bayar tagihan untuk top-up lagi.'
          : `Sisa kuota top-up: ${formatIDR(remaining)}`}
      </div>
    </section>
  );
}
