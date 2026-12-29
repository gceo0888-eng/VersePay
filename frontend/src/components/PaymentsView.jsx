import React, { useEffect, useMemo, useState } from 'react';
import { formatIDR } from '../utils/versePayFormat';

const PAYMENT_CATEGORIES = [
  {
    id: 'ppob',
    label: 'PPOB',
    items: [
      {
        id: 'pulsa',
        name: 'Pulsa',
        desc: 'Isi pulsa prabayar semua operator',
        fee: 1500,
        packs: [
          { label: '5rb', amount: 6000, validity: '5 hari' },
          { label: '10rb', amount: 11000, validity: '15 hari', tag: 'HEMAT' },
          { label: '20rb', amount: 20500, validity: '25 hari', tag: 'POPULER' },
          { label: '50rb', amount: 50000, validity: '45 hari' },
          { label: '100rb', amount: 99500, validity: '90 hari' },
        ],
      },
      {
        id: 'pln',
        name: 'Token PLN',
        desc: 'Token listrik prabayar instan',
        fee: 2500,
        packs: [
          { label: '20rb', amount: 22500, validity: 'kWh' },
          { label: '50rb', amount: 52500, validity: 'kWh', tag: 'POPULER' },
          { label: '100rb', amount: 102500, validity: 'kWh' },
          { label: '200rb', amount: 202500, validity: 'kWh' },
        ],
      },
      {
        id: 'data',
        name: 'Paket Data',
        desc: 'Kuota internet utama & apps',
        fee: 1500,
        packs: [
          { label: '3GB', amount: 25000, validity: '30 hari' },
          { label: '10GB', amount: 55000, validity: '30 hari', tag: 'HEMAT' },
          { label: '25GB', amount: 95000, validity: '30 hari', tag: 'POPULER' },
        ],
      },
      {
        id: 'internet',
        name: 'Internet',
        desc: 'Tagihan ISP & Wi-Fi rumah',
        fee: 2500,
        packs: [
          { label: 'Paket 150rb', amount: 152500, validity: 'Bulanan' },
          { label: 'Paket 300rb', amount: 302500, validity: 'Bulanan', tag: 'POPULER' },
        ],
      },
      {
        id: 'pdam',
        name: 'Air PDAM',
        desc: 'Tagihan air bersih daerah',
        fee: 2500,
        packs: [
          { label: 'Tagihan 45rb', amount: 47500, validity: 'Periode ini' },
          { label: 'Tagihan 90rb', amount: 92500, validity: 'Periode ini' },
        ],
      },
    ],
  },
  {
    id: 'ewallet',
    label: 'E-Wallet',
    items: [
      {
        id: 'dana',
        name: 'DANA',
        desc: 'Top-up saldo DANA instan',
        fee: 1000,
        packs: [
          { label: '25rb', amount: 26000, validity: 'Instan' },
          { label: '50rb', amount: 51000, validity: 'Instan', tag: 'POPULER' },
          { label: '100rb', amount: 101000, validity: 'Instan' },
        ],
      },
      {
        id: 'gopay',
        name: 'GoPay',
        desc: 'Top-up saldo GoPay instan',
        fee: 1000,
        packs: [
          { label: '25rb', amount: 26000, validity: 'Instan' },
          { label: '50rb', amount: 51000, validity: 'Instan', tag: 'POPULER' },
          { label: '100rb', amount: 101000, validity: 'Instan' },
        ],
      },
    ],
  },
  {
    id: 'game',
    label: 'Game & Voucher',
    items: [
      {
        id: 'ff',
        name: 'Free Fire',
        desc: 'Diamond Free Fire langsung masuk',
        fee: 1000,
        packs: [
          { label: '70 DM', amount: 11000, validity: 'UID' },
          { label: '140 DM', amount: 21000, validity: 'UID', tag: 'POPULER' },
          { label: '355 DM', amount: 51000, validity: 'UID' },
        ],
      },
      {
        id: 'ml',
        name: 'Mobile Legends',
        desc: 'Diamonds MLBB via User ID & Zone',
        fee: 1000,
        packs: [
          { label: '86 DM', amount: 22000, validity: 'ID + Zone' },
          { label: '172 DM', amount: 44000, validity: 'ID + Zone', tag: 'POPULER' },
        ],
      },
    ],
  },
];

export default function PaymentsView({
  initialService = null,
  onPayService,
  onSubMenuChange,
}) {
  const [activeCat, setActiveCat] = useState('ppob');
  const [selectedService, setSelectedService] = useState(null);
  const [targetId, setTargetId] = useState('');
  const [selectedPackIdx, setSelectedPackIdx] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    onSubMenuChange?.(Boolean(selectedService));
  }, [selectedService, onSubMenuChange]);

  useEffect(() => {
    return () => {
      onSubMenuChange?.(false);
    };
  }, [onSubMenuChange]);

  useEffect(() => {
    if (!initialService) return;
    const [catId, itemId] = String(initialService).split(':');
    const cat = PAYMENT_CATEGORIES.find((c) => c.id === catId);
    const item = cat?.items.find((i) => i.id === itemId);
    if (cat && item) {
      setActiveCat(cat.id);
      setSelectedService(item);
      setSelectedPackIdx(0);
      setErrorMsg('');
    }
  }, [initialService]);

  const currentCategory = useMemo(
    () => PAYMENT_CATEGORIES.find((c) => c.id === activeCat) || PAYMENT_CATEGORIES[0],
    [activeCat]
  );

  function handleSelectService(item) {
    setSelectedService(item);
    setSelectedPackIdx(0);
    setErrorMsg('');
  }

  function handleBackToMenu() {
    setSelectedService(null);
    setErrorMsg('');
    onSubMenuChange?.(false);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!selectedService) return;
    const cleanTarget = targetId.trim();
    if (!cleanTarget) {
      setErrorMsg('Masukkan nomor tujuan / ID akun terlebih dahulu.');
      return;
    }
    const pack = selectedService.packs[selectedPackIdx] || selectedService.packs[0];
    const totalAmount = Number(pack?.amount || 0);
    const adminFee = Number(selectedService.fee || 0);
    const baseAmount = Math.max(0, totalAmount - adminFee);

    setErrorMsg('');
    onPayService?.({
      recipient: `${selectedService.name} • ${cleanTarget}`,
      amount: totalAmount,
      baseAmount,
      adminFee,
      note: `${selectedService.name} (${pack.label})`,
      source: 'payments',
    });
  }

  if (selectedService) {
    const activePack = selectedService.packs[selectedPackIdx] || selectedService.packs[0];

    return (
      <div className="lg-view-enter">
        <div className="lg-detail-topbar">
          <div>
            <h1 className="lg-large-title">Payments</h1>
            <p className="lg-subtitle">Pilih paket, cek tujuan, lalu verifikasi keamanan</p>
          </div>
          <button type="button" className="lg-back-pill" onClick={handleBackToMenu}>
            ‹ Kembali
          </button>
        </div>

        <form className="lg-surface" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="lg-section-head" style={{ marginBottom: 0 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 17 }}>{selectedService.name}</div>
              <div style={{ fontSize: 12.5, color: 'var(--lg-muted)' }}>{selectedService.desc}</div>
            </div>
            <button type="button" className="lg-link-btn" onClick={handleBackToMenu}>
              Ganti Layanan
            </button>
          </div>

          <input
            type="text"
            className="lg-input"
            placeholder="Nomor HP / ID pelanggan (contoh: 081234567890)"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
          />

          <div className="lg-pack-grid">
            {selectedService.packs.map((pack, idx) => (
              <button
                key={pack.label}
                type="button"
                className={`lg-pack-card ${idx === selectedPackIdx ? 'is-selected' : ''}`}
                onClick={() => setSelectedPackIdx(idx)}
              >
                {pack.tag && <span className="lg-promo-tag">{pack.tag}</span>}
                <div style={{ fontWeight: 800, fontSize: 15 }}>{pack.label}</div>
                <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>{pack.validity}</div>
                <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--lg-blue)', marginTop: 4 }}>
                  {formatIDR(pack.amount)}
                </div>
              </button>
            ))}
          </div>

          {errorMsg && <div className="lg-dana-error">{errorMsg}</div>}

          <button type="submit" className="lg-btn-primary">
            Cek &amp; Lanjutkan • {formatIDR(activePack?.amount || 0)}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="lg-view-enter">
      <div>
        <h1 className="lg-large-title">Payments</h1>
        <p className="lg-subtitle">Pilih kategori layanan untuk mulai transaksi</p>
      </div>

      <div className="lg-chip-row" role="tablist" aria-label="Kategori Pembayaran">
        {PAYMENT_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={activeCat === cat.id}
            className={`lg-chip ${activeCat === cat.id ? 'is-active' : ''}`}
            onClick={() => setActiveCat(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <section className="lg-inset-list">
        {currentCategory.items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="lg-row"
            onClick={() => handleSelectService(item)}
          >
            <div>
              <div style={{ fontWeight: 700 }}>{item.name}</div>
              <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>{item.desc}</div>
            </div>
            <span style={{ color: 'var(--lg-blue)', fontWeight: 700 }}>›</span>
          </button>
        ))}
      </section>
    </div>
  );
}
