import React, { useEffect, useMemo, useState } from 'react';
import { formatIDR } from '../utils/versePayFormat';

const CATEGORIES = [
  {
    id: 'ppob',
    label: 'PPOB',
    subtitle: 'Pulsa, paket data, listrik, internet & air',
  },
  {
    id: 'ewallet',
    label: 'E-Wallet',
    subtitle: 'Top-up saldo dompet digital instan',
  },
  {
    id: 'game',
    label: 'Game & Voucher',
    subtitle: 'Diamond & voucher game langsung masuk',
  },
];

const SERVICES = [
  {
    id: 'ppob:pulsa',
    category: 'ppob',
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
    category: 'ppob',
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
    category: 'ppob',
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
    id: 'ppob:internet',
    category: 'ppob',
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
    category: 'ppob',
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
  {
    id: 'ewallet:dana',
    category: 'ewallet',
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
    category: 'ewallet',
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
    category: 'game',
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
];

function CategoryVectorIcon({ categoryId }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    width: 18,
    height: 18,
    'aria-hidden': 'true',
  };

  if (categoryId === 'ewallet') {
    return (
      <svg {...props}>
        <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        <rect x="13" y="10" width="8" height="5" rx="1.5" />
      </svg>
    );
  }

  if (categoryId === 'game') {
    return (
      <svg {...props}>
        <rect x="2.5" y="6.5" width="19" height="11" rx="4" />
        <path d="M7.5 12h3M9 10.5v3" />
        <circle cx="16" cy="12" r="1.2" />
      </svg>
    );
  }

  return (
    <svg {...props}>
      <path d="M13 2 4.5 13.5H12l-1 8.5 8.5-11.5H12z" />
    </svg>
  );
}

function parseSeed(seed) {
  if (!seed) return { level: 'categories', category: 'ppob', serviceId: 'ppob:pulsa' };
  const exact = SERVICES.find((s) => s.id === seed);
  if (exact) return { level: 'packages', category: exact.category, serviceId: exact.id };
  if (seed.startsWith('ppob:')) {
    const svc = SERVICES.find((s) => s.id === seed) || SERVICES[0];
    return { level: 'packages', category: 'ppob', serviceId: svc.id };
  }
  if (seed.startsWith('ewallet:')) {
    const svc = SERVICES.find((s) => s.id === seed) || SERVICES[5];
    return { level: 'packages', category: 'ewallet', serviceId: svc.id };
  }
  if (seed.startsWith('game:')) {
    const svc = SERVICES.find((s) => s.id === 'game:ff') || SERVICES[7];
    return { level: 'packages', category: 'game', serviceId: svc.id };
  }
  return { level: 'categories', category: 'ppob', serviceId: 'ppob:pulsa' };
}

export default function PaymentsView({
  initialService = null,
  onPayService,
  onSubMenuChange,
}) {
  const initial = useMemo(() => parseSeed(initialService), [initialService]);
  const [level, setLevel] = useState(initial.level);
  const [selectedCategory, setSelectedCategory] = useState(initial.category);
  const [selectedServiceId, setSelectedServiceId] = useState(initial.serviceId);
  const [customerId, setCustomerId] = useState('');
  const [selectedPkgId, setSelectedPkgId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const service = useMemo(
    () => SERVICES.find((s) => s.id === selectedServiceId) || SERVICES[0],
    [selectedServiceId]
  );

  const categoryServices = useMemo(
    () => SERVICES.filter((s) => s.category === selectedCategory),
    [selectedCategory]
  );

  useEffect(() => {
    const next = parseSeed(initialService);
    setLevel(next.level);
    setSelectedCategory(next.category);
    setSelectedServiceId(next.serviceId);
    const svc = SERVICES.find((s) => s.id === next.serviceId) || SERVICES[0];
    setSelectedPkgId(svc.packages[0]?.id || '');
    setErrorMsg('');
  }, [initialService]);

  useEffect(() => {
    onSubMenuChange?.(level !== 'categories');
  }, [level, onSubMenuChange]);

  const activePackage = useMemo(
    () => service.packages.find((p) => p.id === selectedPkgId) || service.packages[0],
    [service, selectedPkgId]
  );

  const totalAmount = Number(activePackage?.amount || 0) + Number(service.adminFee || 0);

  function handleBack() {
    setErrorMsg('');
    if (level === 'packages') {
      setLevel('services');
      return;
    }
    if (level === 'services') {
      setLevel('categories');
      return;
    }
    onSubMenuChange?.(false);
  }

  function handleSelectCategory(catId) {
    setSelectedCategory(catId);
    setLevel('services');
    setErrorMsg('');
  }

  function handleSelectService(svcId) {
    const nextSvc = SERVICES.find((s) => s.id === svcId) || SERVICES[0];
    setSelectedServiceId(nextSvc.id);
    setSelectedPkgId(nextSvc.packages[0]?.id || '');
    setLevel('packages');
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

  const headerTitle =
    level === 'categories'
      ? 'Payments'
      : level === 'services'
        ? CATEGORIES.find((c) => c.id === selectedCategory)?.label || 'Pilih Layanan'
        : service.label;

  const headerSubtitle =
    level === 'categories'
      ? 'Pilih kategori pembayaran'
      : level === 'services'
        ? 'Pilih layanan yang ingin dibayar'
        : service.subtitle;

  return (
    <div className="lg-view-enter">
      <div className="lg-detail-topbar">
        <div>
          <h1 className="lg-large-title">{headerTitle}</h1>
          <p className="lg-subtitle">{headerSubtitle}</p>
        </div>
        {level !== 'categories' && (
          <button type="button" className="lg-back-pill" onClick={handleBack}>
            Kembali
          </button>
        )}
      </div>

      {level === 'categories' && (
        <section className="lg-inset-list">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="lg-row"
              onClick={() => handleSelectCategory(cat.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="lg-service-icon">
                  <CategoryVectorIcon categoryId={cat.id} />
                </span>
                <div>
                  <div style={{ fontWeight: 800 }}>{cat.label}</div>
                  <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>{cat.subtitle}</div>
                </div>
              </div>
              <span style={{ color: 'var(--lg-blue)', fontWeight: 800 }}>›</span>
            </button>
          ))}
        </section>
      )}

      {level === 'services' && (
        <section className="lg-inset-list">
          {categoryServices.map((item) => (
            <button
              key={item.id}
              type="button"
              className="lg-row"
              onClick={() => handleSelectService(item.id)}
            >
              <div>
                <div style={{ fontWeight: 800 }}>{item.label}</div>
                <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>{item.subtitle}</div>
              </div>
              <span style={{ color: 'var(--lg-blue)', fontWeight: 800 }}>›</span>
            </button>
          ))}
        </section>
      )}

      {level === 'packages' && (
        <form
          onSubmit={handleSubmit}
          className="lg-surface"
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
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
                      className="whitespace-nowrap"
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
