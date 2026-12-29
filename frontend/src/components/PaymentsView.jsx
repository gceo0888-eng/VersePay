import React, { useEffect, useMemo, useState } from 'react';
import { formatIDR } from '../utils/versePayFormat';

const SERVICES = [
  {
    id: 'ppob:pulsa',
    label: 'Pulsa',
    subtitle: 'Isi pulsa prabayar semua operator',
    placeholder: 'Nomor HP pelanggan (contoh: 081234567890)',
    groupTitle: 'HEMAT POPULER',
    adminFee: 0,
    packages: [
      { id: 'p-5', title: '5rb', meta: '5 hari', amount: 6000 },
      { id: 'p-10', title: '10rb', meta: '15 hari', amount: 11000 },
      { id: 'p-20', title: '20rb', meta: '25 hari', amount: 20500 },
      { id: 'p-50', title: '50rb', meta: '45 hari', amount: 50000 },
      { id: 'p-100', title: '100rb', meta: '90 hari', amount: 99500 },
    ],
  },
  {
    id: 'ppob:data',
    label: 'Paket Data',
    subtitle: 'Kuota internet utama & harian',
    placeholder: 'Nomor HP pelanggan (contoh: 081234567890)',
    groupTitle: 'KUOTA FAVORIT',
    adminFee: 0,
    packages: [
      { id: 'd-1', title: '3 GB', meta: '7 hari', amount: 15000 },
      { id: 'd-2', title: '10 GB', meta: '30 hari', amount: 35000 },
      { id: 'd-3', title: '25 GB', meta: '30 hari', amount: 65000 },
      { id: 'd-4', title: '50 GB', meta: '30 hari', amount: 98000 },
    ],
  },
  {
    id: 'ppob:pln',
    label: 'PLN',
    subtitle: 'Token listrik prabayar',
    placeholder: 'Nomor meter / ID pelanggan PLN',
    groupTitle: 'NOMINAL TOKEN',
    adminFee: 2500,
    packages: [
      { id: 'pln-20', title: 'Token 20', meta: 'Prabayar', amount: 20000 },
      { id: 'pln-50', title: 'Token 50', meta: 'Prabayar', amount: 50000 },
      { id: 'pln-100', title: 'Token 100', meta: 'Prabayar', amount: 100000 },
      { id: 'pln-200', title: 'Token 200', meta: 'Prabayar', amount: 200000 },
    ],
  },
  {
    id: 'ewallet:dana',
    label: 'DANA',
    subtitle: 'Top-up saldo DANA instan',
    placeholder: 'Nomor HP akun DANA',
    groupTitle: 'PILIHAN NOMINAL',
    adminFee: 1000,
    packages: [
      { id: 'dn-20', title: '20rb', meta: 'E-Wallet', amount: 20000 },
      { id: 'dn-50', title: '50rb', meta: 'E-Wallet', amount: 50000 },
      { id: 'dn-100', title: '100rb', meta: 'E-Wallet', amount: 100000 },
      { id: 'dn-250', title: '250rb', meta: 'E-Wallet', amount: 250000 },
    ],
  },
  {
    id: 'ewallet:gopay',
    label: 'GoPay',
    subtitle: 'Top-up saldo GoPay instan',
    placeholder: 'Nomor HP akun GoPay',
    groupTitle: 'PILIHAN NOMINAL',
    adminFee: 1000,
    packages: [
      { id: 'gp-20', title: '20rb', meta: 'E-Wallet', amount: 20000 },
      { id: 'gp-50', title: '50rb', meta: 'E-Wallet', amount: 50000 },
      { id: 'gp-100', title: '100rb', meta: 'E-Wallet', amount: 100000 },
      { id: 'gp-250', title: '250rb', meta: 'E-Wallet', amount: 250000 },
    ],
  },
  {
    id: 'game:ff',
    label: 'Free Fire',
    subtitle: 'Diamond Free Fire langsung masuk',
    placeholder: 'Player ID / UID Free Fire',
    groupTitle: 'POPULER',
    adminFee: 0,
    packages: [
      { id: 'ff-70', title: '70 DM', meta: 'UID', amount: 11000 },
      { id: 'ff-140', title: '140 DM', meta: 'UID', amount: 21000 },
      { id: 'ff-355', title: '355 DM', meta: 'UID', amount: 51000 },
      { id: 'ff-720', title: '720 DM', meta: 'UID', amount: 101000 },
    ],
  },
  {
    id: 'ppob:internet',
    label: 'Internet',
    subtitle: 'Tagihan WiFi & broadband rumah',
    placeholder: 'ID pelanggan internet',
    groupTitle: 'PAKET BULANAN',
    adminFee: 2500,
    packages: [
      { id: 'net-1', title: 'Basic', meta: '30 hari', amount: 150000 },
      { id: 'net-2', title: 'Stream', meta: '30 hari', amount: 250000 },
      { id: 'net-3', title: 'Pro', meta: '30 hari', amount: 350000 },
    ],
  },
  {
    id: 'ppob:pdam',
    label: 'Air PDAM',
    subtitle: 'Pembayaran tagihan air bersih',
    placeholder: 'Nomor pelanggan PDAM',
    groupTitle: 'ESTIMASI TAGIHAN',
    adminFee: 2500,
    packages: [
      { id: 'pd-1', title: 'Rumahtangga', meta: 'Bulanan', amount: 45000 },
      { id: 'pd-2', title: 'Menengah', meta: 'Bulanan', amount: 90000 },
      { id: 'pd-3', title: 'Besar', meta: 'Bulanan', amount: 165000 },
    ],
  },
];

function resolveService(seed) {
  if (!seed) return SERVICES[0];
  const exact = SERVICES.find((s) => s.id === seed);
  if (exact) return exact;
  if (seed.startsWith('ppob:')) {
    const sub = seed.replace('ppob:', '');
    return SERVICES.find((s) => s.id === `ppob:${sub}`) || SERVICES[0];
  }
  if (seed.startsWith('ewallet:')) {
    const sub = seed.replace('ewallet:', '');
    return SERVICES.find((s) => s.id === `ewallet:${sub}`) || SERVICES[3];
  }
  if (seed.startsWith('game:')) {
    return SERVICES.find((s) => s.id === 'game:ff') || SERVICES[5];
  }
  return SERVICES[0];
}

export default function PaymentsView({
  initialService = null,
  onPayService,
  onSubMenuChange,
}) {
  const [selectedServiceId, setSelectedServiceId] = useState(
    () => resolveService(initialService).id
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [selectedPkgId, setSelectedPkgId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const service = useMemo(
    () => SERVICES.find((s) => s.id === selectedServiceId) || SERVICES[0],
    [selectedServiceId]
  );

  useEffect(() => {
    const resolved = resolveService(initialService);
    setSelectedServiceId(resolved.id);
    setSelectedPkgId(resolved.packages[0]?.id || '');
    setErrorMsg('');
  }, [initialService]);

  useEffect(() => {
    onSubMenuChange?.(pickerOpen);
  }, [pickerOpen, onSubMenuChange]);

  const activePackage = useMemo(
    () => service.packages.find((p) => p.id === selectedPkgId) || service.packages[0],
    [service, selectedPkgId]
  );

  const totalAmount = Number(activePackage?.amount || 0) + Number(service.adminFee || 0);

  function handleSelectService(nextId) {
    const nextService = SERVICES.find((s) => s.id === nextId) || SERVICES[0];
    setSelectedServiceId(nextService.id);
    setSelectedPkgId(nextService.packages[0]?.id || '');
    setPickerOpen(false);
    setErrorMsg('');
  }

  function handleSubmit(e) {
    e.preventDefault();
    const cleanId = customerId.trim();
    if (!cleanId) {
      setErrorMsg('Masukkan nomor tujuan atau ID pelanggan terlebih dahulu.');
      return;
    }
    if (!activePackage) {
      setErrorMsg('Pilih paket terlebih dahulu.');
      return;
    }
    setErrorMsg('');
    onPayService?.({
      recipient: `${service.label} • ${cleanId}`,
      amount: totalAmount,
      baseAmount: Number(activePackage.amount || 0),
      adminFee: Number(service.adminFee || 0),
      note: `${service.label} (${activePackage.title})`,
      source: 'payments',
    });
  }

  return (
    <div className="lg-view-enter">
      <div className="lg-detail-topbar">
        <div>
          <h1 className="lg-large-title">Payments</h1>
          <p className="lg-subtitle">Pilih paket, cek tujuan, lalu verifikasi keamanan</p>
        </div>
        <button
          type="button"
          className="lg-back-pill"
          onClick={() => setPickerOpen((prev) => !prev)}
        >
          {pickerOpen ? 'Tutup Daftar' : 'Ganti Layanan'}
        </button>
      </div>

      {pickerOpen ? (
        <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontWeight: 800, fontSize: 15 }}>Pilih Layanan</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            {SERVICES.map((item) => {
              const isCurrent = item.id === service.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectService(item.id)}
                  style={{
                    border: isCurrent
                      ? '1.5px solid var(--lg-blue)'
                      : '1px solid var(--lg-border)',
                    background: isCurrent ? 'rgba(0, 102, 227, 0.09)' : '#ffffff',
                    color: 'var(--lg-text)',
                    borderRadius: 16,
                    padding: '12px 12px',
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                    cursor: 'pointer',
                  }}
                >
                  <strong style={{ fontSize: 14, color: isCurrent ? 'var(--lg-blue)' : 'var(--lg-text)' }}>
                    {item.label}
                  </strong>
                  <span style={{ fontSize: 11.5, color: 'var(--lg-muted)' }}>{item.subtitle}</span>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="lg-surface"
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{service.label}</div>
              <div style={{ fontSize: 12.5, color: 'var(--lg-muted)' }}>{service.subtitle}</div>
            </div>
            <button
              type="button"
              className="lg-back-pill"
              onClick={() => setPickerOpen(true)}
            >
              Ganti Layanan
            </button>
          </div>

          <input
            type="text"
            inputMode="text"
            className="lg-input"
            placeholder={service.placeholder}
            value={customerId}
            onChange={(e) => {
              setErrorMsg('');
              setCustomerId(e.target.value);
            }}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div
              style={{
                fontSize: 11.5,
                fontWeight: 800,
                letterSpacing: '0.06em',
                color: 'var(--lg-muted)',
              }}
            >
              {service.groupTitle}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 10,
              }}
            >
              {service.packages.map((pkg) => {
                const isSelected = activePackage?.id === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setSelectedPkgId(pkg.id);
                    }}
                    style={{
                      border: isSelected
                        ? '1.5px solid var(--lg-blue)'
                        : '1px solid var(--lg-border)',
                      background: isSelected ? 'rgba(0, 102, 227, 0.08)' : '#ffffff',
                      borderRadius: 16,
                      padding: '12px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: 4,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <strong style={{ fontSize: 15, color: 'var(--lg-text)' }}>{pkg.title}</strong>
                      <span style={{ fontSize: 11, color: 'var(--lg-muted)', fontWeight: 700 }}>
                        {pkg.meta}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: 'var(--lg-blue)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatIDR(pkg.amount)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {service.adminFee > 0 && (
            <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>
              Biaya admin layanan: <strong>{formatIDR(service.adminFee)}</strong>
            </div>
          )}

          {errorMsg && <div className="lg-dana-error">{errorMsg}</div>}

          <button type="submit" className="lg-btn-primary">
            Cek &amp; Lanjutkan • {formatIDR(totalAmount)}
          </button>
        </form>
      )}
    </div>
  );
}
