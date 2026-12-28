import React, { useState } from 'react';

const BILLS = [
  { id: 'pulsa', label: 'Pulsa & Data', code: 'TELCO' },
  { id: 'pln', label: 'Listrik PLN', code: 'PLN' },
  { id: 'internet', label: 'Internet', code: 'ISP' },
  { id: 'emoney', label: 'E-Toll', code: 'CARD' },
];

export default function PaymentsView({ onSendTransfer, onPayBill }) {
  const [recipient, setRecipient] = useState('Budi Demo');
  const [amount, setAmount] = useState('25000');
  const [note, setNote] = useState('Transfer VersePay');
  const [billTarget, setBillTarget] = useState('081234567890');
  const [selectedBill, setSelectedBill] = useState(BILLS[0]);

  function submitTransfer(e) {
    e.preventDefault();
    onSendTransfer?.({
      recipient: recipient.trim() || 'Penerima Demo',
      amount: Number(amount || 0),
      note: note.trim() || 'Transfer VersePay',
    });
  }

  function submitBill(e) {
    e.preventDefault();
    onPayBill?.({
      recipient: `${selectedBill.label} (${billTarget})`,
      amount: 20000,
      note: `Bayar ${selectedBill.label}`,
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <h1 className="lg-large-title">Payments</h1>
        <p className="lg-subtitle">Transfer instan dan pembayaran tagihan harian</p>
      </div>

      <form onSubmit={submitTransfer} className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>Transfer Sesama / Rekening</div>
        <input
          className="lg-input"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="Nama atau nomor tujuan"
        />
        <input
          className="lg-input"
          type="number"
          min="1"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Nominal (IDR)"
        />
        <input
          className="lg-input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Catatan (opsional)"
        />
        <button type="submit" className="lg-btn-primary">
          Kirim Pembayaran
        </button>
      </form>

      <form onSubmit={submitBill} className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>Tagihan & Isi Ulang</div>
        <div className="lg-service-grid">
          {BILLS.map((b) => {
            const active = selectedBill.id === b.id;
            return (
              <button
                key={b.id}
                type="button"
                className="lg-service-item"
                style={{
                  borderColor: active ? 'var(--lg-blue)' : 'var(--lg-hairline)',
                  background: active ? 'rgba(0, 102, 214, 0.08)' : '#f8fafc',
                }}
                onClick={() => setSelectedBill(b)}
              >
                <div className="lg-service-icon">{b.code}</div>
                <span>{b.label}</span>
              </button>
            );
          })}
        </div>
        <input
          className="lg-input"
          value={billTarget}
          onChange={(e) => setBillTarget(e.target.value)}
          placeholder="ID Pelanggan / Nomor HP"
        />
        <button type="submit" className="lg-btn-secondary">
          Bayar {selectedBill.label} (Rp 20.000)
        </button>
      </form>
    </div>
  );
}
