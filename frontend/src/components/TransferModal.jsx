import React, { useState } from 'react';

const PRESETS = [10000, 25000, 50000, 100000, 250000, 500000];

export default function TransferModal({ open, onClose, onRequestSecurity }) {
  const [phone, setPhone] = useState('081234567890');
  const [amount, setAmount] = useState(25000);
  const [note, setNote] = useState('Transfer VersePay');

  if (!open) return null;

  const numericAmount = Number(amount || 0);

  function handleSubmit(e) {
    e.preventDefault();
    if (!phone.trim() || numericAmount <= 0) return;
    const cleanNote = note.trim() || 'Transfer VersePay';
    onClose?.();
    onRequestSecurity?.({
      recipient: phone.trim(),
      amount: numericAmount,
      note: cleanNote,
      source: 'transfer',
    });
  }

  return (
    <div className="lg-sheet-backdrop" onClick={onClose}>
      <form className="lg-sheet" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className="lg-sheet-handle" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 18 }}>Transfer Saldo</div>
            <button type="button" className="lg-link-btn" onClick={onClose}>Tutup</button>
          </div>

          <input
            className="lg-input"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Nomor telepon penerima (contoh: 0812...)"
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
                Rp {val.toLocaleString('id-ID')}
              </button>
            ))}
          </div>

          <input
            className="lg-input"
            type="number"
            min="1000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Masukkan nominal transfer"
            required
          />

          <input
            className="lg-input"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan (opsional)"
          />

          <button type="submit" className="lg-btn-primary">
            Lanjut Verifikasi
          </button>
        </div>
      </form>
    </div>
  );
}
