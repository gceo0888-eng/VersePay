import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';

export default function ConfirmTxModal({
  open,
  draftTx,
  currentBalance = 0,
  submitting = false,
  onClose,
  onConfirm,
}) {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || !draftTx || typeof document === 'undefined') return null;

  const amount = Number(draftTx.amount || 0);
  const baseAmount = Number(draftTx.baseAmount ?? amount);
  const adminFee = Number(draftTx.adminFee ?? 0);
  const remaining = Math.max(0, Number(currentBalance || 0) - amount);

  return createPortal(
    <div
      className="lg-sheet-backdrop vp-modal-center-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose?.();
      }}
    >
      <div
        className="lg-sheet vp-modal-center-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lg-sheet-handle" />

        <div className="vp-modal-head">
          <div>
            <div className="vp-modal-title">Konfirmasi</div>
            <div className="vp-modal-sub">Periksa rincian pembayaran</div>
          </div>
          <button
            type="button"
            className="lg-back-pill"
            disabled={submitting}
            onClick={onClose}
          >
            Batal
          </button>
        </div>

        <div className="vp-confirm-amount">{formatIDR(amount)}</div>

        <div className="lg-inset-list">
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Layanan</span>
            <strong>{draftTx.note || 'Pembayaran'}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Tujuan</span>
            <strong style={{ textAlign: 'right', wordBreak: 'break-all' }}>
              {draftTx.recipient || 'VersePay'}
            </strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Nominal Dasar</span>
            <strong>{formatIDR(baseAmount)}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Biaya Admin</span>
            <strong>{adminFee === 0 ? 'Gratis' : formatIDR(adminFee)}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Sisa Saldo</span>
            <strong style={{ color: 'var(--lg-teal)' }}>{formatIDR(remaining)}</strong>
          </div>
        </div>

        <div className="vp-modal-actions-2">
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
            disabled={submitting}
            onClick={() => onConfirm?.(draftTx)}
          >
            {submitting ? 'Memproses...' : 'Lanjut Verifikasi'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
