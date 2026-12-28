import React, { useEffect, useState } from 'react';
import {
  buildDestinationPreview,
  calculateAdminFee,
  formatIDR,
  validateTarget,
} from '../utils/versePayFormat';

const PRESETS = [10000, 25000, 50000, 100000, 250000, 500000];

export default function TransferModal({ open, onClose, onRequestSecurity }) {
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState(25000);
  const [note, setNote] = useState('Transfer Saldo');
  const [step, setStep] = useState('form'); // 'form' | 'preview'
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!open) {
      setStep('form');
      setError('');
      setPreview(null);
    }
  }, [open]);

  if (!open) return null;

  const numericAmount = Number(amount || 0);
  const adminFee = calculateAdminFee('transfer', numericAmount);
  const totalAmount = numericAmount + adminFee;

  function handleCheckDestination(e) {
    e.preventDefault();
    const check = validateTarget('phone', phone);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    if (numericAmount < 1000) {
      setError('Nominal transfer minimal Rp 1.000.');
      return;
    }
    setError('');
    setPreview({
      target: check.normalized,
      ...buildDestinationPreview('phone', check.normalized, 'VersePay'),
    });
    setStep('preview');
  }

  function handleProceedPin() {
    if (!preview) return;
    const cleanNote = note.trim() || 'Transfer Saldo';
    onClose?.();
    onRequestSecurity?.({
      recipient: `${preview.accountName} (${preview.target})`,
      amount: totalAmount,
      baseAmount: numericAmount,
      adminFee,
      note: cleanNote,
      source: 'transfer',
    });
  }

  return (
    <div className="lg-sheet-backdrop" onClick={onClose}>
      <div className="lg-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="lg-sheet-handle" />

        {step === 'form' ? (
          <form onSubmit={handleCheckDestination} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>Transfer Saldo</div>
              <button type="button" className="lg-link-btn" onClick={onClose}>
                Tutup
              </button>
            </div>

            <input
              className="lg-input"
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (error) setError('');
              }}
              placeholder="Masukkan nomor HP penerima (contoh: 081234567890)"
              required
            />

            <div className="lg-preset-grid">
              {PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  className={`lg-preset-btn ${numericAmount === val ? 'is-active' : ''}`}
                  onClick={() => setAmount(val)}
                >
                  {formatIDR(val)}
                </button>
              ))}
            </div>

            <input
              className="lg-input"
              type="number"
              min="1000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Nominal transfer (IDR)"
              required
            />

            <input
              className="lg-input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan (opsional)"
            />

            {error && (
              <div style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600 }}>{error}</div>
            )}

            <button type="submit" className="lg-btn-primary">
              Cek Penerima
            </button>
          </form>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>Ringkasan Transfer</div>
              <button type="button" className="lg-link-btn" onClick={() => setStep('form')}>
                ‹ Ubah
              </button>
            </div>

            <div className="lg-inset-list">
              <div className="lg-row">
                <span style={{ color: 'var(--lg-muted)' }}>Penerima</span>
                <strong>{preview.accountName}</strong>
              </div>
              <div className="lg-row">
                <span style={{ color: 'var(--lg-muted)' }}>Nomor Tujuan</span>
                <strong>{preview.target}</strong>
              </div>
              <div className="lg-row">
                <span style={{ color: 'var(--lg-muted)' }}>Nominal</span>
                <strong>{formatIDR(numericAmount)}</strong>
              </div>
              <div className="lg-row">
                <span style={{ color: 'var(--lg-muted)' }}>Biaya Admin</span>
                <strong>Gratis</strong>
              </div>
              <div className="lg-row">
                <span style={{ color: 'var(--lg-muted)' }}>Total Bayar</span>
                <strong style={{ color: 'var(--lg-blue)' }}>{formatIDR(totalAmount)}</strong>
              </div>
            </div>

            <button type="button" className="lg-btn-primary" onClick={handleProceedPin}>
              Lanjut Verifikasi PIN / Biometrik
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
