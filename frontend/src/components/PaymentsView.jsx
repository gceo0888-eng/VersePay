import React, { useState } from 'react';

const CATEGORIES = {
  ppob: {
    label: 'PPOB',
    items: [
      { id: 'pulsa', label: 'Pulsa', tag: 'TEL', price: 20000 },
      { id: 'data', label: 'Paket Data', tag: '5G', price: 35000 },
      { id: 'pln', label: 'Token PLN', tag: '⚡', price: 50000 },
      { id: 'pdam', label: 'Air PDAM', tag: 'H2O', price: 45000 },
      { id: 'internet', label: 'Internet', tag: 'NET', price: 150000 },
      { id: 'bpjs', label: 'BPJS', tag: 'MED', price: 35000 },
      { id: 'tv', label: 'TV Kabel', tag: 'TV', price: 75000 },
      { id: 'cicilan', label: 'Cicilan', tag: 'FIN', price: 100000 },
    ],
  },
  ewallet: {
    label: 'E-Wallet',
    items: [
      { id: 'dana', label: 'DANA', tag: 'DN', price: 50000 },
      { id: 'gopay', label: 'GoPay', tag: 'GP', price: 50000 },
      { id: 'ovo', label: 'OVO', tag: 'OV', price: 50000 },
      { id: 'shopeepay', label: 'ShopeePay', tag: 'SP', price: 50000 },
    ],
  },
  voucher: {
    label: 'Game & Voucher',
    items: [
      { id: 'ff', label: 'Free Fire', tag: 'FF', price: 20000 },
      { id: 'ml', label: 'Mobile Legends', tag: 'ML', price: 25000 },
      { id: 'google', label: 'Google Play', tag: 'GP+', price: 50000 },
      { id: 'steam', label: 'Steam Wallet', tag: 'STM', price: 60000 },
    ],
  },
};

export default function PaymentsView({ onPayService }) {
  const [catKey, setCatKey] = useState('ppob');
  const [customerId, setCustomerId] = useState('081234567890');
  const [selected, setSelected] = useState(CATEGORIES.ppob.items[0]);

  const currentCat = CATEGORIES[catKey] || CATEGORIES.ppob;

  function handleSelectCategory(key) {
    setCatKey(key);
    setSelected(CATEGORIES[key].items[0]);
  }

  function handleBuy(e) {
    e.preventDefault();
    onPayService?.({
      recipient: `${selected.label} (${customerId || 'DEMO'})`,
      amount: selected.price,
      note: `Pembelian ${selected.label}`,
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <h1 className="lg-large-title">Payments</h1>
        <p className="lg-subtitle">Pembelian pulsa, tagihan, e-wallet, dan voucher</p>
      </div>

      <div className="lg-chip-row">
        {Object.entries(CATEGORIES).map(([key, cat]) => (
          <button
            key={key}
            type="button"
            className={`lg-chip ${catKey === key ? 'is-active' : ''}`}
            onClick={() => handleSelectCategory(key)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <section className="lg-surface">
        <div className="lg-service-grid">
          {currentCat.items.map((item) => {
            const active = selected.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className="lg-service-item"
                style={{
                  borderColor: active ? 'var(--lg-blue)' : 'var(--lg-hairline)',
                  background: active ? 'rgba(0, 102, 214, 0.08)' : '#f8fafc',
                }}
                onClick={() => setSelected(item)}
              >
                <div className="lg-service-icon">{item.tag}</div>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <form onSubmit={handleBuy} className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>
          {selected.label} • Rp {selected.price.toLocaleString('id-ID')}
        </div>
        <input
          className="lg-input"
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          placeholder="Nomor HP / ID Pelanggan / User ID"
          required
        />
        <button type="submit" className="lg-btn-primary">
          Bayar {selected.label}
        </button>
      </form>
    </div>
  );
}
