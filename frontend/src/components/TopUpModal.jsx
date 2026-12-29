import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';
import {
  getRemainingBalanceQuota,
  MAX_WALLET_BALANCE,
  validateTopUpAmount,
} from '../utils/walletLimits';

const PRESETS = [25000, 50000, 100000, 250000, 500000, 1000000];

export default function TopUpModal({ open, balance = 0, onClose, onConfirm }) {
  const [amountInput, setAmountInput] = useState('50000');
  const [errorMsg, setErrorMsg] = useState('');

  const remainingQuota = getRemainingBalanceQuota(balance);
  const parsedAmount = Number(amountInput || 0);
  const isOverLimit = parsedAmount > remainingQuota;

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (remainingQuota > 0 && parsedAmount > remainingQuota) {
      setAmountInput(String(Math.min(50000, remainingQuota)));
    }
  }, [open, remainingQuota]);

  if (!open || typeof document === 'undefined') return null;

  function handleSubmit(e) {
    e.preventDefault();
    const check = validateTopUpAmount(balance, parsedAmount);
    if (!check.ok) {
      setErrorMsg(check.message);
      return;
    }
    setErrorMsg('');
    onConfirm?.(parsedAmount);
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
        <div style={{ fontSize: 18, fontWeight: 800 }}>Top Up Saldo QRIS</div>
        <div style={{ fontSize: 12.5, color: 'var(--lg-muted)' }}>
          Sisa kuota: <strong>{formatIDR(remainingQuota)}</strong> (Maks {formatIDR(MAX_WALLET_BALANCE)})
        </div>

        <div className="lg-preset-grid">
          {PRESETS.map((preset) => {
            const disabled = preset > remainingQuota;
            const active = parsedAmount === preset && !disabled;
            return (
              <button
                key={preset}
                type="button"
                disabled={disabled}
                className={`lg-preset-btn ${active ? 'is-active' : ''}`}
                style={disabled ? { opacity: 0.42, cursor: 'not-allowed' } : undefined}
                onClick={() => {
                  setErrorMsg('');
                  setAmountInput(String(preset));
                }}
              >
                {formatIDR(preset)}
              </button>
            );
          })}
        </div>

        <input
          type="number"
          min="1"
          step="1000"
          className="lg-input"
          placeholder="Nominal top-up (Rp)"
          value={amountInput}
          onChange={(e) => {
            setErrorMsg('');
            setAmountInput(e.target.value);
          }}
        />

        {(errorMsg || isOverLimit) && (
          <div className="lg-dana-error">
            {errorMsg || `Melebihi batas saldo maksimal Rp 2.000.000. Sisa kuota: ${formatIDR(remainingQuota)}.`}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 4 }}>
          <button type="button" className="lg-btn-secondary" onClick={onClose}>
            Batal
          </button>
          <button
            type="submit"
            className="lg-btn-primary"
            disabled={remainingQuota === 0 || isOverLimit || parsedAmount <= 0}
            style={
              remainingQuota === 0 || isOverLimit || parsedAmount <= 0
                ? { opacity: 0.5, cursor: 'not-allowed' }
                : undefined
            }
          >
            Lanjut Top Up
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
