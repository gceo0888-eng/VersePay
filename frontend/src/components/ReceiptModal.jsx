import React from 'react';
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
  if (!receipt) return null;

  const amount = Number(receipt.amount || 0);
  const fee = Number(receipt.adminFee || 0);
  const authLabel =
    receipt.authMethod === 'biometric'
      ? 'Biometrik'
      : receipt.authMethod === 'pin'
        ? 'PIN 6-Digit'
        : 'Saldo VersePay';

  function buildReceiptText() {
    return [
      'STRUK DIGITAL VERSEPAY',
      `ID: ${receipt.id}`,
      `Layanan: ${receipt.note || 'Transaksi'}`,
      `Tujuan: ${receipt.recipient}`,
      `Nominal: ${formatIDR(amount)}`,
      `Biaya Admin: ${formatIDR(fee)}`,
      `Metode: ${authLabel}`,
      `Waktu: ${formatDateID(receipt.createdAt)}`,
    ].join('\n');
  }

  async function handleCopyRef() {
    try {
      await navigator.clipboard?.writeText(receipt.id);
      onNotice?.(`Ref ${receipt.id} disalin`);
    } catch {
      onNotice?.(`Ref: ${receipt.id}`);
    }
  }

  async function handleShareReceipt() {
    const text = buildReceiptText();
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: `Struk VersePay • ${receipt.id}`,
          text,
        });
        onNotice?.('Struk berhasil dibagikan');
        return;
      }
      await navigator.clipboard?.writeText(text);
      onNotice?.('Ringkasan struk disalin ke clipboard');
    } catch (err) {
      if (err?.name === 'AbortError') return;
      try {
        await navigator.clipboard?.writeText(text);
        onNotice?.('Ringkasan struk disalin ke clipboard');
      } catch {
        onNotice?.('Gagal membagikan struk');
      }
    }
  }

  return (
    <div
      className="lg-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Struk Transaksi"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="lg-sheet">
        <div className="lg-sheet-handle" />
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <span className="lg-receipt-badge">TRANSAKSI BERHASIL</span>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 8, color: 'var(--lg-blue)' }}>
            {formatIDR(amount)}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--lg-muted)', marginTop: 2 }}>
            Ref: {receipt.id} • {formatDateID(receipt.createdAt)}
          </div>
        </div>

        <div className="lg-inset-list">
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Layanan</span>
            <strong>{receipt.note || 'Transaksi'}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Tujuan</span>
            <strong>{receipt.recipient}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Biaya Admin</span>
            <strong>{formatIDR(fee)}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Metode</span>
            <strong>{authLabel}</strong>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
          <button type="button" className="lg-btn-secondary" onClick={handleShareReceipt}>
            Bagikan Struk
          </button>
          <button type="button" className="lg-btn-secondary" onClick={handleCopyRef}>
            Salin Ref
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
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
                amount: target.amount,
                adminFee: target.adminFee,
                note: target.note,
                source: 'repeat',
              });
            }}
          >
            Transaksi Lagi
          </button>
        </div>

        <button
          type="button"
          className="lg-btn-secondary"
          style={{ width: '100%', marginTop: 10 }}
          onClick={onClose}
        >
          Selesai
        </button>
      </div>
    </div>
  );
}
