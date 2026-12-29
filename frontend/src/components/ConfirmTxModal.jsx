import React from 'react';
import { formatIDR } from '../utils/versePayFormat';

export default function ConfirmTxModal({
  open,
  draftTx,
  currentBalance = 0,
  submitting = false,
  onClose,
  onConfirm,
}) {
  if (!open || !draftTx) return null;

  const total = Number(draftTx.amount || 0);
  const fee = Number(draftTx.adminFee || 0);
  const base = Number(draftTx.baseAmount ?? Math.max(0, total - fee));
  const remainingBalance = Number(currentBalance || 0) - total;

  return (
    <div
      className="lg-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Konfirmasi Transaksi"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose?.();
      }}
    >
      <div className="lg-sheet">
        <div className="lg-sheet-handle" />
        <div className="lg-security-head">
          <div>
            <div className="lg-security-title">Konfirmasi Pembayaran</div>
            <div className="lg-security-sub">Periksa detail sebelum lanjut ke PIN / Biometrik</div>
          </div>
          <button
            type="button"
            className="lg-btn-secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Batal
          </button>
        </div>

        <div className="lg-security-amount">{formatIDR(total)}</div>

        <section className="lg-inset-list" style={{ marginTop: 8 }}>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Layanan</span>
            <strong>{draftTx.note || 'Transaksi Keluar'}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Merchant / Tujuan</span>
            <strong>{draftTx.recipient}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Nominal Dasar</span>
            <strong>{formatIDR(base)}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Biaya Admin</span>
            <strong>{formatIDR(fee)}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Sisa Saldo</span>
            <strong style={{ color: remainingBalance >= 0 ? 'var(--lg-teal)' : '#dc2626' }}>
              {formatIDR(Math.max(0, remainingBalance))}
            </strong>
          </div>
        </section>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 10, marginTop: 14 }}>
          <button
            type="button"
            className="lg-btn-secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Ubah
          </button>
          <button
            type="button"
            className="lg-btn-primary"
            disabled={submitting || remainingBalance < 0}
            onClick={() => onConfirm?.(draftTx)}
          >
            {submitting ? 'Memproses...' : 'Lanjut Verifikasi'}
          </button>
        </div>
      </div>
    </div>
  );
}
