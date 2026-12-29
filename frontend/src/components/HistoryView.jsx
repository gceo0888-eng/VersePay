import React, { useEffect, useState } from 'react';
import { formatIDR } from '../utils/versePayFormat';
import { MAX_WALLET_BALANCE } from '../utils/walletLimits';

const HIDE_BALANCE_KEY = 'versepay_hide_balance_v1';

const POPULAR_SERVICES = [
  { id: 'ppob:pulsa', icon: 'pulsa', label: 'Pulsa' },
  { id: 'ppob:data', icon: 'data', label: 'Paket Data' },
  { id: 'ppob:pln', icon: 'pln', label: 'PLN' },
  { id: 'ewallet:dana', icon: 'dana', label: 'DANA' },
  { id: 'ewallet:gopay', icon: 'gopay', label: 'GoPay' },
  { id: 'game:ff', icon: 'game', label: 'Free Fire' },
  { id: 'ppob:internet', icon: 'internet', label: 'Internet' },
  { id: 'ppob:pdam', icon: 'pdam', label: 'Air PDAM' },
];

function readLocalHideBalance() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(HIDE_BALANCE_KEY) === '1';
  } catch {
    return false;
  }
}

function EyeIcon({ hidden }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="18"
      height="18"
      aria-hidden="true"
    >
      <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
      {hidden && <path d="M4 20 20 4" />}
    </svg>
  );
}

function PopularServiceIcon({ kind }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    width: 18,
    height: 18,
    'aria-hidden': 'true',
  };

  switch (kind) {
    case 'pulsa':
      return (
        <svg {...props}>
          <rect x="7" y="2.5" width="10" height="19" rx="2" />
          <path d="M11 18h2" />
        </svg>
      );
    case 'data':
      return (
        <svg {...props}>
          <path d="M5 12.55a11 11 0 0 1 14.08 0" />
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
          <circle cx="12" cy="19.5" r="1" />
        </svg>
      );
    case 'pln':
      return (
        <svg {...props}>
          <path d="M13 2 4.5 13.5H12l-1 8.5 8.5-11.5H12z" />
        </svg>
      );
    case 'dana':
    case 'gopay':
      return (
        <svg {...props}>
          <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
          <rect x="13" y="10" width="8" height="5" rx="1.5" />
        </svg>
      );
    case 'game':
      return (
        <svg {...props}>
          <rect x="2.5" y="6.5" width="19" height="11" rx="4" />
          <path d="M7.5 12h3M9 10.5v3" />
          <circle cx="16" cy="12" r="1.2" />
        </svg>
      );
    case 'internet':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3a14.5 14.5 0 0 0 0 18 14.5 14.5 0 0 0 0-18" />
        </svg>
      );
    case 'pdam':
      return (
        <svg {...props}>
          <path d="M12 3.5C8.2 8.2 6 11.4 6 14.5a6 6 0 0 0 12 0c0-3.1-2.2-6.3-6-11z" />
        </svg>
      );
    default:
      return null;
  }
}

export default function HomeView({
  wallet,
  transactions = [],
  hideBalance: hideBalanceProp,
  onToggleHideBalance,
  onOpenTopUp,
  onOpenSend,
  onOpenQris,
  onOpenService,
  onOpenHistory,
  onOpenTxDetail,
}) {
  const [localHideBalance, setLocalHideBalance] = useState(readLocalHideBalance);

  useEffect(() => {
    if (typeof hideBalanceProp === 'boolean') {
      setLocalHideBalance(hideBalanceProp);
    }
  }, [hideBalanceProp]);

  const hideBalance =
    typeof hideBalanceProp === 'boolean' ? hideBalanceProp : localHideBalance;

  function handleToggleBalanceVisibility() {
    const next = !hideBalance;
    setLocalHideBalance(next);
    try {
      window.localStorage.setItem(HIDE_BALANCE_KEY, next ? '1' : '0');
    } catch {
      // Abaikan jika storage diblokir
    }
    onToggleHideBalance?.(next);
  }

  const balance = Number(wallet?.balance || 0);
  const ratio = Math.max(0, Math.min(1, balance / MAX_WALLET_BALANCE));
  const remainingTopUp = Math.max(0, MAX_WALLET_BALANCE - balance);
  const recentTx = transactions.slice(0, 3);

  return (
    <div className="lg-view-enter">
      <div>
        <h1 className="lg-large-title">VersePay</h1>
        <p className="lg-subtitle">Halo, {wallet?.owner || 'Vanz'}</p>
      </div>

      <section className="lg-balance-card">
        <div style={{ fontSize: 12, opacity: 0.9, fontWeight: 700 }}>
          Saldo Aktif • {wallet?.walletId || 'VP-8820-9012'}
        </div>
        <div className="vp-home-balance-row">
          <div className="lg-balance-amount">
            {hideBalance ? 'Rp •••••••' : formatIDR(balance)}
          </div>
          <button
            type="button"
            className="vp-home-eye-btn"
            aria-label={hideBalance ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
            onClick={handleToggleBalanceVisibility}
          >
            <EyeIcon hidden={hideBalance} />
          </button>
        </div>
        <div className="lg-balance-actions">
          <button type="button" className="lg-quick-btn" onClick={onOpenTopUp}>
            + Top Up QRIS
          </button>
          <button type="button" className="lg-quick-btn" onClick={onOpenSend}>
            Kirim Saldo
          </button>
        </div>
      </section>

      <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
          <span style={{ color: 'var(--lg-muted)', fontWeight: 700 }}>Batas Saldo Maksimal</span>
          <strong style={{ color: 'var(--lg-blue)' }}>
            {hideBalance ? 'Rp •••••••' : formatIDR(balance)} / {formatIDR(MAX_WALLET_BALANCE)}
          </strong>
        </div>
        <div
          style={{
            height: 8,
            borderRadius: 999,
            background: 'rgba(15, 23, 42, 0.08)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${ratio * 100}%`,
              height: '100%',
              background: 'linear-gradient(90deg, var(--lg-blue-deep), var(--lg-blue))',
            }}
          />
        </div>
        <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>
          Sisa kuota top-up: {hideBalance ? 'Rp •••••••' : formatIDR(remainingTopUp)}
        </div>
      </section>

      <section className="lg-surface">
        <div className="lg-section-head">
          <strong style={{ fontSize: 15 }}>Layanan Populer</strong>
          <button type="button" className="lg-link-btn" onClick={() => onOpenService?.('ppob')}>
            Semua
          </button>
        </div>
        <div className="lg-service-grid">
          {POPULAR_SERVICES.map((svc) => (
            <button
              key={svc.id}
              type="button"
              className="lg-service-item"
              onClick={() => onOpenService?.(svc.id)}
            >
              <span className="lg-service-icon">
                <PopularServiceIcon kind={svc.icon} />
              </span>
              <span>{svc.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="lg-section-head" style={{ marginBottom: 0 }}>
          <strong style={{ fontSize: 15 }}>Aktivitas Terakhir</strong>
          <button type="button" className="lg-link-btn" onClick={onOpenHistory}>
            Riwayat
          </button>
        </div>
        <div className="lg-inset-list">
          {recentTx.length === 0 ? (
            <div className="lg-row" style={{ color: 'var(--lg-muted)' }}>
              Belum ada transaksi.
            </div>
          ) : (
            recentTx.map((tx) => {
              const isCredit = Number(tx.amount) >= 0;
              return (
                <button
                  key={tx.id}
                  type="button"
                  className="lg-row vp-tx-row"
                  onClick={() => onOpenTxDetail?.(tx)}
                >
                  <div className="vp-tx-left">
                    <div className="vp-tx-title truncate">{tx.title || tx.note || 'Transaksi'}</div>
                    <div className="vp-tx-sub truncate">
                      {tx.counterparty || tx.recipient || 'VersePay'}
                    </div>
                  </div>
                  <strong
                    className="vp-tx-amount whitespace-nowrap shrink-0"
                    style={{ color: isCredit ? '#0f766e' : 'var(--lg-text)' }}
                  >
                    {isCredit ? '+' : '-'}
                    {hideBalance ? 'Rp •••••••' : formatIDR(Math.abs(Number(tx.amount || 0)))}
                  </strong>
                </button>
              );
            })
          )}
        </div>
      </section>

      <button type="button" className="lg-btn-secondary" onClick={onOpenQris}>
        Buka QRIS Saya
      </button>
    </div>
  );
}
