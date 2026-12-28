import React, { useEffect, useState } from 'react';
import QrisSvgBox from './QrisSvgBox';

const PRESETS = [20000, 50000, 100000, 200000, 500000, 1000000];

export default function TopUpModal({ open, walletId, onClose, onConfirmPaid }) {
  const [amount, setAmount] = useState(50000);
  const [step, setStep] = useState('input'); // 'input' | 'qris'
  const [secondsLeft, setSecondsLeft] = useState(300);

  useEffect(() => {
    if (!open) {
      setStep('input');
      setSecondsLeft(300);
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!open || step !== 'qris') return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [open, step]);

  if (!open) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const numericAmount = Number(amount || 0);
  const payload = `000201010212VERSEPAY|${walletId}|TOPUP|${numericAmount}`;

  return (
    <div className="lg-sheet-backdrop" onClick={onClose}>
      <div className="lg-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="lg-sheet-handle" />

        {step === 'input' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>Top-Up Saldo</div>
              <button type="button" className="lg-link-btn" onClick={onClose}>Tutup</button>
            </div>

            <div className="lg-preset-grid">
              {PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  className={`lg-preset-btn ${numericAmount === val ? 'is-active' : ''}`}
                  onClick={() => setAmount(val)}
                >
                  Rp {val.toLocaleString('id-ID')}
                </button>
              ))}
            </div>

            <input
              className="lg-input"
              type="number"
              min="10000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Masukkan nominal top-up"
            />

            <button
              type="button"
              className="lg-btn-primary"
              disabled={numericAmount < 1000}
              onClick={() => {
                setSecondsLeft(300);
                setStep('qris');
              }}
            >
              Bayar
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 17 }}>QRIS Pembayaran Top-Up</div>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#0066d6' }}>
                Sisa waktu {mins}:{secs}
              </span>
            </div>

            <QrisSvgBox payload={payload} amount={numericAmount} label="QRIS TOP-UP DEMO" />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button type="button" className="lg-btn-secondary" onClick={() => setStep('input')}>
                Ubah Nominal
              </button>
              <button
                type="button"
                className="lg-btn-primary"
                disabled={secondsLeft === 0}
                onClick={() => {
                  onConfirmPaid?.(numericAmount);
                  onClose?.();
                }}
              >
                Selesai Bayar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
