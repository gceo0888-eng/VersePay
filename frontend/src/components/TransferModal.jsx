import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';

const PRESETS = [10000, 25000, 50000, 100000, 250000, 500000];

function formatDots(digits) {
  const clean = String(digits || '').replace(/\D/g, '');
  if (!clean) return '';
  return Number(clean).toLocaleString('id-ID');
}

export default function TransferModal({ open, onClose, onRequestSecurity }) {
  const [recipient, setRecipient] = useState('');
  const [amountDigits, setAmountDigits] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const numericAmount = Number(amountDigits || 0);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    setErrorMsg('');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  function handleSubmit(e) {
    e.preventDefault();
    const cleanRecipient = recipient.trim();
    if (!cleanRecipient) {
      setErrorMsg('Masukkan nomor HP tujuan / penerima.');
      return;
    }
    if (numericAmount <= 0) {
      setErrorMsg('Masukkan nominal transfer yang valid.');
      return;
    }

    setErrorMsg('');
    onRequestSecurity?.({
      recipient: cleanRecipient,
      amount: numericAmount,
      baseAmount: numericAmount,
      adminFee: 0,
      note: 'Transfer Saldo',
      source: 'transfer',
    });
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
      <form
        className="lg-sheet vp-profile-sheet"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <div className="lg-sheet-handle" />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Transfer Saldo</div>
          <button type="button" className="lg-link-btn" onClick={onClose}>
            Tutup
          </button>
        </div>

        <input
          type="text"
          inputMode="tel"
          className="lg-input"
          placeholder="Masukkan nomor HP penerima (contoh: 081234567890)"
          value={recipient}
          onChange={(e) => {
            setErrorMsg('');
            setRecipient(e.target.value);
          }}
        />

        <div className="lg-preset-grid">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`lg-preset-btn ${numericAmount === preset ? 'is-active' : ''}`}
              onClick={() => {
                setErrorMsg('');
                setAmountDigits(String(preset));
              }}
            >
              {formatIDR(preset)}
            </button>
          ))}
        </div>

        <input
          type="text"
          inputMode="numeric"
          className="lg-input"
          placeholder="Nominal transfer (contoh: 20.000)"
          value={formatDots(amountDigits)}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '');
            setErrorMsg('');
            setAmountDigits(digits);
          }}
        />

        {errorMsg && <div className="lg-dana-error">{errorMsg}</div>}

        <button type="submit" className="lg-btn-primary">
          Cek Penerima
        </button>
      </form>
    </div>,
    document.body
  );
}
