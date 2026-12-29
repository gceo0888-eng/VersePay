import React from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';

function formatDateID(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Baru saja';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ReceiptModal({
  receipt,
  onClose,
  onViewHistory,
  onRepeat,
  onNotice,
}) {
  if (!receipt || typeof document === 'undefined') return null;

  const absAmount = Math.abs(Number(receipt.amount || 0));
  const adminFee = Number(receipt.adminFee || 0);
  const methodLabel =
    receipt.authMethod === 'qris' ? 'QRIS' : 'Transfer';

  async function handleCopyRef() {
    try {
      await navigator.clipboard?.writeText(receipt.id);
      onNotice?.(`Ref ${receipt.id} disalin`);
    } catch {
      onNotice?.(`Ref: ${receipt.id}`);
    }
  }

  async function handleShare() {
    const text = [
      'VersePay • Transaksi Berhasil',
      `Nominal: ${formatIDR(absAmount)}`,
      `Layanan: ${receipt.note || 'Transfer Saldo'}`,
      `Tujuan: ${receipt.recipient || 'VersePay'}`,
      `Metode: ${methodLabel}`,
      `Ref: ${receipt.id}`,
    ].join('\n');

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: 'Struk VersePay', text });
        return;
      } catch {
        // Fallback ke clipboard
      }
    }
    try {
      await navigator.clipboard?.writeText(text);
      onNotice?.('Struk disalin');
    } catch {
      onNotice?.('Struk siap dibagikan');
    }
  }

  return createPortal(
    <div
      className="lg-sheet-backdrop vp-profile-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className="lg-sheet vp-profile-sheet"
        onClick={(e) => e.stopPropagation()}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <div className="lg-sheet-handle" />

        <div style={{ textAlign: 'center' }}>
          <span className="lg-receipt-badge">TRANSAKSI BERHASIL</span>
          <div
            style={{
              fontSize: 30,
              fontWeight: 900,
              color: 'var(--lg-blue)',
              marginTop: 10,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formatIDR(absAmount)}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--lg-muted)', marginTop: 4 }}>
            Ref: {receipt.id} • {formatDateID(receipt.createdAt)}
          </div>
        </div>

        <div className="lg-inset-list">
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Layanan</span>
            <strong>{receipt.note || 'Transfer Saldo'}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Tujuan</span>
            <strong style={{ textAlign: 'right' }}>{receipt.recipient || 'VersePay'}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Biaya Admin</span>
            <strong>{formatIDR(adminFee)}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Metode</span>
            <strong>{methodLabel}</strong>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <button type="button" className="lg-btn-secondary" onClick={handleShare}>
            Bagikan Struk
          </button>
          <button type="button" className="lg-btn-secondary" onClick={handleCopyRef}>
            Salin Ref
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <button
            type="button"
            className="lg-btn-secondary"
            onClick={() => {
              onClose?.();
              onViewHistory?.();
            }}
          >
            Lihat Riwayat
          </button>
          <button
            type="button"
            className="lg-btn-primary"
            onClick={() => {
              const target = receipt;
              onClose?.();
              onRepeat?.({
                recipient: target.recipient,
                amount: absAmount,
                baseAmount: Math.max(0, absAmount - adminFee),
                adminFee,
                note: target.note || 'Transfer Saldo',
                source: 'transfer',
              });
            }}
          >
            Transaksi Lagi
          </button>
        </div>

        <button type="button" className="lg-btn-primary" onClick={onClose}>
          Selesai
        </button>
      </div>
    </div>,
    document.body
  );
}
