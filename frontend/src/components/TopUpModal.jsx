import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';
import {
  getRemainingBalanceQuota,
  MAX_WALLET_BALANCE,
  validateTopUpAmount,
} from '../utils/walletLimits';

const PRESETS = [25000, 50000, 100000, 250000, 500000, 1000000];

function formatDots(digits) {
  const clean = String(digits || '').replace(/\D/g, '');
  if (!clean) return '';
  return Number(clean).toLocaleString('id-ID');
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

export default function TopUpModal({
  open,
  balance = 0,
  walletId = 'VP-8820-9012',
  onClose,
  onConfirm,
  onConfirmPaid,
}) {
  const [step, setStep] = useState('amount'); // 'amount' | 'qris'
  const [amountDigits, setAmountDigits] = useState('50000');
  const [errorMsg, setErrorMsg] = useState('');

  const remainingQuota = getRemainingBalanceQuota(balance);
  const parsedAmount = Number(amountDigits || 0);
  const isOverLimit = parsedAmount > remainingQuota;

  const qrPayload = useMemo(
    () => `VERSEPAY|${walletId}|TOPUP|${parsedAmount}`,
    [walletId, parsedAmount]
  );
  const qrMatrix = useMemo(() => buildQrMatrix(qrPayload), [qrPayload]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    setStep('amount');
    setErrorMsg('');
    if (remainingQuota > 0 && parsedAmount > remainingQuota) {
      setAmountDigits(String(Math.min(50000, remainingQuota)));
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open, remainingQuota]);

  if (!open || typeof document === 'undefined') return null;

  function handleProceedToQris(e) {
    e.preventDefault();
    const check = validateTopUpAmount(balance, parsedAmount);
    if (!check.ok) {
      setErrorMsg(check.message);
      return;
    }
    setErrorMsg('');
    setStep('qris');
  }

  function handleFinishTopUp() {
    const check = validateTopUpAmount(balance, parsedAmount);
    if (!check.ok) {
      setErrorMsg(check.message);
      setStep('amount');
      return;
    }
    const handler = onConfirm || onConfirmPaid;
    handler?.(parsedAmount);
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

        {step === 'amount' ? (
          <form onSubmit={handleProceedToQris} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
                      setAmountDigits(String(preset));
                    }}
                  >
                    {formatIDR(preset)}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              inputMode="numeric"
              className="lg-input"
              placeholder="Masukkan nominal bebas (contoh: 50.000)"
              value={formatDots(amountDigits)}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '');
                setErrorMsg('');
                setAmountDigits(digits);
              }}
            />

            {(errorMsg || isOverLimit) && (
              <div className="lg-dana-error">
                {errorMsg || `Saldo telah mencapai batas maksimal. Sisa kuota: ${formatIDR(remainingQuota)}.`}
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
                Lanjut ke QRIS
              </button>
            </div>
          </form>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>Scan QRIS Top-Up</div>
                <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>Nominal sesuai input</div>
              </div>
              <button type="button" className="lg-back-pill" onClick={() => setStep('amount')}>
                Ubah Nominal
              </button>
            </div>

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

            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--lg-blue)', fontVariantNumeric: 'tabular-nums' }}>
                {formatIDR(parsedAmount)}
              </div>
              <div style={{ fontSize: 12, color: 'var(--lg-muted)', marginTop: 2 }}>{qrPayload}</div>
            </div>

            <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button type="button" className="lg-btn-secondary" onClick={onClose}>
                Tutup
              </button>
              <button type="button" className="lg-btn-primary" onClick={handleFinishTopUp}>
                Konfirmasi Bayar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
