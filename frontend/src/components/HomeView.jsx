import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';
import { MAX_WALLET_BALANCE } from '../utils/walletLimits';

const HIDE_BALANCE_KEY = 'versepay_hide_balance_v1';
const PERMANENT_ACCOUNT_ID = 'VP-8820-9012';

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

function normalizePhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '+6281234567891';
  if (digits.startsWith('0')) return `+62${digits.slice(1)}`;
  return `+${digits}`;
}

function buildQrMatrix(payload) {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const cells = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inFinder =
        (r < 7 && c < 7) ||
        (r < 7 && c >= size - 7) ||
        (r >= size - 7 && c < 7);
      let dark = false;
      if (inFinder) {
        const lr = r >= size - 7 ? r - (size - 7) : r;
        const lc = c >= size - 7 ? c - (size - 7) : c;
        dark =
          lr === 0 ||
          lr === 6 ||
          lc === 0 ||
          lc === 6 ||
          (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
      } else {
        const mix = (hash ^ (r * 37 + c * 17) ^ ((r * c) % 13)) >>> 0;
        dark = mix % 3 === 0;
      }
      cells.push(dark);
    }
  }
  return { size, cells };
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

function HomeModal({ open, title, subtitle, onClose, children }) {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="lg-sheet-backdrop vp-modal-center-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className="lg-sheet vp-modal-center-sheet vp-profile-modal-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lg-sheet-handle" />
        <div className="vp-modal-head">
          <div>
            <div className="vp-modal-title">{title}</div>
            {subtitle && <div className="vp-modal-sub">{subtitle}</div>}
          </div>
          <button type="button" className="lg-back-pill" onClick={onClose}>
            Tutup
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

export default function HomeView({
  wallet,
  transactions = [],
  hideBalance: hideBalanceProp,
  onToggleHideBalance,
  onOpenTopUp,
  onOpenSend,
  onOpenTransfer,
  onSendTransfer,
  onOpenQris,
  onOpenService,
  onOpenHistory,
  onOpenTxDetail,
  onSelectTx,
  onNotice,
}) {
  const [localHideBalance, setLocalHideBalance] = useState(readLocalHideBalance);
  const [fallbackModal, setFallbackModal] = useState(null);
  const [recipientPhone, setRecipientPhone] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [sendNote, setSendNote] = useState('');
  const [sendError, setSendError] = useState('');

  useEffect(() => {
    if (typeof hideBalanceProp === 'boolean') {
      setLocalHideBalance(hideBalanceProp);
    }
  }, [hideBalanceProp]);

  const hideBalance =
    typeof hideBalanceProp === 'boolean' ? hideBalanceProp : localHideBalance;

  const accountId = wallet?.walletId || PERMANENT_ACCOUNT_ID;
  const ownerName = wallet?.owner || 'Vanz';
  const normalizedPhone = normalizePhone(wallet?.phone);
  const permanentQrisPayload = `VERSEPAY|QRIS|${accountId}|${normalizedPhone}`;
  const qrMatrix = useMemo(
    () => buildQrMatrix(permanentQrisPayload),
    [permanentQrisPayload]
  );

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

  function handleOpenSendClick() {
    if (typeof onOpenSend === 'function') {
      onOpenSend();
      return;
    }
    if (typeof onOpenTransfer === 'function') {
      onOpenTransfer();
      return;
    }
    setSendError('');
    setFallbackModal('send');
  }

  function handleOpenQrisClick() {
    if (typeof onOpenQris === 'function') {
      onOpenQris();
      return;
    }
    setFallbackModal('qris');
  }

  async function handleCopyAccountId() {
    try {
      await navigator.clipboard?.writeText(accountId);
      onNotice?.(`ID ${accountId} disalin`);
    } catch {
      onNotice?.(`ID: ${accountId}`);
    }
  }

  function handleSaveQrImage() {
    if (typeof document === 'undefined') return;
    const cellPx = 14;
    const pad = 28;
    const sizePx = qrMatrix.size * cellPx + pad * 2;
    const canvas = document.createElement('canvas');
    canvas.width = sizePx;
    canvas.height = sizePx + 74;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    qrMatrix.cells.forEach((dark, idx) => {
      if (!dark) return;
      const r = Math.floor(idx / qrMatrix.size);
      const c = idx % qrMatrix.size;
      ctx.fillStyle = '#0b1324';
      ctx.fillRect(pad + c * cellPx, pad + r * cellPx, cellPx, cellPx);
    });

    const badgeSize = 54;
    const badgeX = (sizePx - badgeSize) / 2;
    const badgeY = (sizePx - badgeSize) / 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(badgeX - 4, badgeY - 4, badgeSize + 8, badgeSize + 8);
    ctx.fillStyle = '#0066e3';
    ctx.fillRect(badgeX, badgeY, badgeSize, badgeSize);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VP', sizePx / 2, sizePx / 2 + 1);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(ownerName, sizePx / 2, sizePx + 24);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 14px sans-serif';
    ctx.fillText(`${accountId} • ${normalizedPhone}`, sizePx / 2, sizePx + 50);

    const link = document.createElement('a');
    link.download = `VersePay-QRIS-${accountId}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onNotice?.('Gambar QRIS disimpan');
  }

  function handleSubmitFallbackSend(e) {
    e.preventDefault();
    const cleanPhone = normalizePhone(recipientPhone);
    const numericAmount = Number(String(sendAmount || '').replace(/\D/g, ''));

    if (!cleanPhone || cleanPhone.length < 10) {
      setSendError('Masukkan nomor HP tujuan VersePay yang valid.');
      return;
    }
    if (!numericAmount || numericAmount < 1000) {
      setSendError('Nominal transfer minimal Rp 1.000.');
      return;
    }
    if (numericAmount > balance) {
      setSendError('Saldo VersePay tidak mencukupi.');
      return;
    }

    setSendError('');
    onSendTransfer?.({
      recipient: cleanPhone,
      amount: numericAmount,
      baseAmount: numericAmount,
      adminFee: 0,
      note: sendNote.trim() || 'Transfer Sesama VersePay',
      source: 'transfer',
    });
    setRecipientPhone('');
    setSendAmount('');
    setSendNote('');
    setFallbackModal(null);
    onNotice?.(`Permintaan kirim ${formatIDR(numericAmount)} ke ${cleanPhone} diproses`);
  }

  const balance = Number(wallet?.balance || 0);
  const ratio = Math.max(0, Math.min(1, balance / MAX_WALLET_BALANCE));
  const remainingTopUp = Math.max(0, MAX_WALLET_BALANCE - balance);
  const recentTx = transactions.slice(0, 3);

  return (
    <div className="lg-view-enter">
      <div>
        <h1 className="lg-large-title">VersePay</h1>
        <p className="lg-subtitle">Halo, {ownerName}</p>
      </div>

      <section className="lg-balance-card">
        <div style={{ fontSize: 12, opacity: 0.9, fontWeight: 700 }}>
          Saldo Aktif • {accountId}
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
          <button type="button" className="lg-quick-btn" onClick={handleOpenSendClick}>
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
                  onClick={() => (onOpenTxDetail || onSelectTx)?.(tx)}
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

      <button type="button" className="lg-btn-secondary" onClick={handleOpenQrisClick}>
        Buka QRIS Saya
      </button>

      <HomeModal
        open={fallbackModal === 'qris'}
        title="QRIS Saya"
        subtitle="Kode QR permanen berbasis ID & nomor akun"
        onClose={() => setFallbackModal(null)}
      >
        <div className="vp-qris-card">
          <div className="vp-qr-id-box">{accountId}</div>
          <div className="vp-qris-merchant">{ownerName}</div>
          <div className="vp-qris-meta">{normalizedPhone}</div>
          <div className="lg-qr-frame">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${qrMatrix.size}, 9px)`,
                gap: 0,
                width: qrMatrix.size * 9,
                height: qrMatrix.size * 9,
              }}
            >
              {qrMatrix.cells.map((dark, idx) => (
                <div
                  key={idx}
                  style={{
                    width: 9,
                    height: 9,
                    background: dark ? '#0b1324' : '#ffffff',
                  }}
                />
              ))}
            </div>
            <div className="lg-qr-center-badge">VP</div>
          </div>
          <div className="vp-qris-payload">{permanentQrisPayload}</div>
          <div className="vp-modal-actions-2" style={{ width: '100%' }}>
            <button type="button" className="lg-btn-secondary" onClick={handleSaveQrImage}>
              Simpan Gambar QR
            </button>
            <button type="button" className="lg-btn-primary" onClick={handleCopyAccountId}>
              Salin ID
            </button>
          </div>
        </div>
      </HomeModal>

      <HomeModal
        open={fallbackModal === 'send'}
        title="Kirim Saldo"
        subtitle="Transfer khusus sesama pengguna VersePay"
        onClose={() => setFallbackModal(null)}
      >
        <form onSubmit={handleSubmitFallbackSend} className="vp-modal-form">
          <input
            type="tel"
            className="lg-input"
            placeholder="Nomor HP penerima (contoh: 081234567890)"
            value={recipientPhone}
            onChange={(e) => setRecipientPhone(e.target.value)}
          />
          <input
            type="number"
            min={1000}
            className="lg-input"
            placeholder="Nominal (Rp)"
            value={sendAmount}
            onChange={(e) => setSendAmount(e.target.value)}
          />
          <input
            type="text"
            className="lg-input"
            placeholder="Catatan (opsional)"
            value={sendNote}
            onChange={(e) => setSendNote(e.target.value)}
          />
          {sendError && <div className="lg-dana-error">{sendError}</div>}
          <button type="submit" className="lg-btn-primary">
            Lanjutkan Kirim Saldo
          </button>
        </form>
      </HomeModal>
    </div>
  );
}
