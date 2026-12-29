import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export default function SecurityPinModal({
  open,
  pendingTx,
  expectedPin = '123456',
  biometricEnabled = true,
  onClose,
  onVerified,
}) {
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    setPin('');
    setErrorMsg('');
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || !pendingTx || typeof document === 'undefined') return null;

  function submitPin(code) {
    if (code === String(expectedPin || '123456')) {
      setErrorMsg('');
      setPin('');
      onVerified?.(pendingTx, 'pin');
      return;
    }
    setErrorMsg('PIN tidak sesuai. Coba lagi.');
    setPin('');
  }

  function handleDigit(d) {
    if (pin.length >= 6) return;
    const next = pin + d;
    setErrorMsg('');
    setPin(next);
    if (next.length === 6) {
      submitPin(next);
    }
  }

  function handleBackspace() {
    setErrorMsg('');
    setPin((prev) => prev.slice(0, -1));
  }

  function handleBiometric() {
    if (!biometricEnabled) return;
    setErrorMsg('');
    setPin('');
    onVerified?.(pendingTx, 'biometric');
  }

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
        className="lg-sheet vp-modal-center-sheet vp-pin-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lg-sheet-handle" />

        <div className="vp-modal-head">
          <div>
            <div className="vp-modal-title">Masukkan PIN</div>
            <div className="vp-modal-sub">
              {pendingTx.note || 'Pembayaran'} • {formatIDR(Math.abs(Number(pendingTx.amount || 0)))}
            </div>
          </div>
          <button type="button" className="lg-back-pill" onClick={onClose}>
            Batal
          </button>
        </div>

        <div className="vp-pin-dots" aria-label={`PIN terisi ${pin.length} dari 6`}>
          {Array.from({ length: 6 }).map((_, i) => (
            <span
              key={i}
              className={`vp-pin-dot ${i < pin.length ? 'is-filled' : ''}`}
            />
          ))}
        </div>

        {errorMsg && <div className="lg-dana-error">{errorMsg}</div>}

        <div className="vp-pin-keypad">
          {DIGITS.map((d) => (
            <button
              key={d}
              type="button"
              className="vp-pin-key"
              onClick={() => handleDigit(d)}
            >
              {d}
            </button>
          ))}

          <button
            type="button"
            className="vp-pin-key vp-pin-key--ghost"
            disabled={!biometricEnabled}
            onClick={handleBiometric}
            aria-label="Verifikasi biometrik"
          >
            BIO
          </button>

          <button
            type="button"
            className="vp-pin-key"
            onClick={() => handleDigit('0')}
          >
            0
          </button>

          <button
            type="button"
            className="vp-pin-key vp-pin-key--ghost"
            onClick={handleBackspace}
            aria-label="Hapus digit"
          >
            ⌫
          </button>
        </div>

        <div className="vp-pin-hint">PIN Demo: {expectedPin}</div>
      </div>
    </div>,
    document.body
  );
}
