import React, { useEffect, useMemo, useState } from 'react';
import {
  buildDestinationPreview,
  calculateAdminFee,
  formatIDR,
  validateTarget,
} from '../utils/versePayFormat';

const PPOB_PRODUCTS = {
  pulsa: {
    label: 'Pulsa',
    kind: 'phone',
    placeholder: 'Nomor HP tujuan (contoh: 081234567890)',
    packs: [
      { id: 'p5', title: '5rb', validity: '5 hari', price: 6000, promo: '' },
      { id: 'p10', title: '10rb', validity: '15 hari', price: 11000, promo: 'HEMAT' },
      { id: 'p20', title: '20rb', validity: '25 hari', price: 20500, promo: 'POPULER' },
      { id: 'p50', title: '50rb', validity: '45 hari', price: 50000, promo: '' },
      { id: 'p100', title: '100rb', validity: '90 hari', price: 99500, promo: '' },
    ],
  },
  data: {
    label: 'Paket Data',
    kind: 'phone',
    placeholder: 'Nomor HP tujuan paket data',
    packs: [
      { id: 'd1', title: '5 GB', validity: '7 hari', price: 25000, promo: 'HEMAT' },
      { id: 'd2', title: '15 GB', validity: '30 hari', price: 55000, promo: 'POPULER' },
      { id: 'd3', title: '30 GB', validity: '30 hari', price: 85000, promo: '' },
      { id: 'd4', title: 'Unlimited Aplikasi', validity: '30 hari', price: 65000, promo: '' },
    ],
  },
  pln: {
    label: 'Token PLN',
    kind: 'pln',
    placeholder: 'ID Pelanggan / Nomor Meter PLN',
    packs: [
      { id: 't20', title: 'Token 20rb', validity: 'Prabayar', price: 21500, promo: '' },
      { id: 't50', title: 'Token 50rb', validity: 'Prabayar', price: 51500, promo: 'POPULER' },
      { id: 't100', title: 'Token 100rb', validity: 'Prabayar', price: 101500, promo: '' },
      { id: 't200', title: 'Token 200rb', validity: 'Prabayar', price: 201500, promo: '' },
    ],
  },
  pdam: {
    label: 'Air PDAM',
    kind: 'id',
    placeholder: 'Nomor Pelanggan PDAM',
    packs: [
      { id: 'w1', title: 'Tagihan 35rb', validity: 'Periode ini', price: 36500, promo: '' },
      { id: 'w2', title: 'Tagihan 75rb', validity: 'Periode ini', price: 76500, promo: '' },
    ],
  },
  internet: {
    label: 'Internet',
    kind: 'id',
    placeholder: 'ID Pelanggan Fiber / WiFi',
    packs: [
      { id: 'n1', title: 'Paket 150rb', validity: '30 hari', price: 150000, promo: '' },
      { id: 'n2', title: 'Paket 250rb', validity: '30 hari', price: 250000, promo: 'POPULER' },
    ],
  },
};

const EWALLET_PROVIDERS = [
  { id: 'dana', name: 'VersePay → DANA', shortName: 'DANA', tag: 'DN' },
  { id: 'gopay', name: 'VersePay → GoPay', shortName: 'GoPay', tag: 'GP' },
  { id: 'ovo', name: 'VersePay → OVO', shortName: 'OVO', tag: 'OV' },
  { id: 'shopeepay', name: 'VersePay → ShopeePay', shortName: 'ShopeePay', tag: 'SP' },
];

const EWALLET_PRESETS = [20000, 50000, 100000, 200000, 500000];

const GAMES = [
  {
    id: 'ff',
    name: 'Free Fire',
    tag: 'FF',
    diamond: [
      { id: 'ff70', title: '70 Diamond', validity: 'UID Instan', price: 10000, promo: 'PROMO' },
      { id: 'ff140', title: '140 Diamond', validity: 'UID Instan', price: 19500, promo: 'PROMO' },
      { id: 'ff355', title: '355 Diamond', validity: 'UID Instan', price: 48000, promo: '' },
      { id: 'ff720', title: '720 Diamond', validity: 'UID Instan', price: 95000, promo: '' },
    ],
    membership: [
      { id: 'ffm1', title: 'Weekly Lite', validity: '7 hari', price: 28000, promo: 'PROMO' },
      { id: 'ffm2', title: 'Monthly Pass', validity: '30 hari', price: 82000, promo: '' },
    ],
  },
  {
    id: 'ml',
    name: 'Mobile Legends',
    tag: 'ML',
    diamond: [
      { id: 'ml86', title: '86 Diamond', validity: 'Zone ID', price: 21000, promo: 'PROMO' },
      { id: 'ml172', title: '172 Diamond', validity: 'Zone ID', price: 42000, promo: '' },
      { id: 'ml257', title: '257 Diamond', validity: 'Zone ID', price: 62000, promo: '' },
    ],
    membership: [
      { id: 'mlw', title: 'Weekly Diamond Pass', validity: '7 hari', price: 27500, promo: 'PROMO' },
    ],
  },
  {
    id: 'roblox',
    name: 'Roblox',
    tag: 'RBX',
    diamond: [
      { id: 'rbx80', title: '80 Robux', validity: 'Kode Voucher', price: 18500, promo: 'PROMO' },
      { id: 'rbx400', title: '400 Robux', validity: 'Kode Voucher', price: 82000, promo: '' },
    ],
    membership: [
      { id: 'rbx1m', title: 'Gift Card 100rb', validity: 'Pass Digital', price: 100000, promo: '' },
    ],
  },
];

export default function PaymentsView({ initialService, onPayService }) {
  const [section, setSection] = useState('ppob');
  const [activeSubmenu, setActiveSubmenu] = useState(null);

  const [ppobKey, setPpobKey] = useState('pulsa');
  const [ppobTarget, setPpobTarget] = useState('');
  const [selectedPack, setSelectedPack] = useState(PPOB_PRODUCTS.pulsa.packs[1]);

  const [walletProvider, setWalletProvider] = useState(EWALLET_PROVIDERS[0]);
  const [walletPhone, setWalletPhone] = useState('');
  const [walletAmount, setWalletAmount] = useState(50000);

  const [selectedGame, setSelectedGame] = useState(GAMES[0]);
  const [gameTab, setGameTab] = useState('diamond');
  const [gameUid, setGameUid] = useState('');
  const [selectedGamePack, setSelectedGamePack] = useState(GAMES[0].diamond[0]);

  const [errorText, setErrorText] = useState('');
  const [confirmSheet, setConfirmSheet] = useState(null);

  useEffect(() => {
    if (!initialService) return;
    if (initialService.startsWith('ppob:')) {
      const key = initialService.replace('ppob:', '');
      if (PPOB_PRODUCTS[key]) {
        setSection('ppob');
        setPpobKey(key);
        setSelectedPack(PPOB_PRODUCTS[key].packs[0]);
        setActiveSubmenu(`ppob:${key}`);
        setErrorText('');
      }
    }
  }, [initialService]);

  const currentPpob = PPOB_PRODUCTS[ppobKey] || PPOB_PRODUCTS.pulsa;
  const gamePacks = useMemo(
    () => (gameTab === 'membership' ? selectedGame.membership : selectedGame.diamond),
    [selectedGame, gameTab]
  );

  function openPpobMenu(key) {
    setSection('ppob');
    setPpobKey(key);
    setSelectedPack(PPOB_PRODUCTS[key].packs[0]);
    setActiveSubmenu(`ppob:${key}`);
    setErrorText('');
  }

  function openWalletMenu(provider) {
    setSection('ewallet');
    setWalletProvider(provider);
    setActiveSubmenu('ewallet');
    setErrorText('');
  }

  function openGameMenu(game) {
    setSection('games');
    setSelectedGame(game);
    setGameTab('diamond');
    setSelectedGamePack(game.diamond[0]);
    setActiveSubmenu('games');
    setErrorText('');
  }

  function prepareConfirm({ kind, rawTarget, label, category, detail, baseAmount, note }) {
    const check = validateTarget(kind, rawTarget);
    if (!check.ok) {
      setErrorText(check.error);
      return;
    }
    const amt = Number(baseAmount || 0);
    if (amt < 5000) {
      setErrorText('Nominal transaksi minimal Rp 5.000.');
      return;
    }

    const preview = buildDestinationPreview(kind, check.normalized, label);
    const adminFee = calculateAdminFee(category, amt);
    const totalAmount = amt + adminFee;

    setErrorText('');
    setConfirmSheet({
      title: `Konfirmasi ${label}`,
      target: check.normalized,
      accountName: preview.accountName,
      status: preview.status,
      detail,
      baseAmount: amt,
      adminFee,
      amount: totalAmount,
      recipient: `${preview.accountName} (${check.normalized})`,
      note,
      source: category,
    });
  }

  function executePay() {
    if (!confirmSheet) return;
    const payload = confirmSheet;
    setConfirmSheet(null);
    onPayService?.(payload);
  }

  return (
    <div key={activeSubmenu || section} className="lg-view-enter">
      <div>
        <h1 className="lg-large-title">Pembayaran</h1>
        <p className="lg-subtitle">Pilih layanan, cek tujuan, lalu verifikasi keamanan</p>
      </div>

      <div className="lg-chip-row">
        {[
          { id: 'ppob', label: 'PPOB' },
          { id: 'ewallet', label: 'E-Wallet' },
          { id: 'games', label: 'Game & Voucher' },
        ].map((c) => (
          <button
            key={c.id}
            type="button"
            className={`lg-chip ${section === c.id ? 'is-active' : ''}`}
            onClick={() => {
              setSection(c.id);
              setActiveSubmenu(null);
              setErrorText('');
            }}
          >
            {c.label}
          </button>
        ))}
      </div>

      {!activeSubmenu && section === 'ppob' && (
        <section className="lg-surface">
          <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 10 }}>Layanan PPOB VersePay</div>
          <div className="lg-service-grid">
            {[
              { id: 'pulsa', label: 'Pulsa', tag: 'TEL' },
              { id: 'data', label: 'Paket Data', tag: '5G' },
              { id: 'pln', label: 'Token PLN', tag: '⚡' },
              { id: 'pdam', label: 'Air PDAM', tag: 'H2O' },
              { id: 'internet', label: 'Internet', tag: 'NET' },
            ].map((item) => (
              <button key={item.id} type="button" className="lg-service-item" onClick={() => openPpobMenu(item.id)}>
                <div className="lg-service-icon">{item.tag}</div>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {!activeSubmenu && section === 'ewallet' && (
        <section className="lg-surface">
          <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 10 }}>Isi Saldo E-Wallet</div>
          <div className="lg-service-grid">
            {EWALLET_PROVIDERS.map((p) => (
              <button key={p.id} type="button" className="lg-service-item" onClick={() => openWalletMenu(p)}>
                <div className="lg-service-icon">{p.tag}</div>
                <span>{p.shortName}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {!activeSubmenu && section === 'games' && (
        <section className="lg-surface">
          <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 10 }}>VersePay Game & Voucher</div>
          <div className="lg-service-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            {GAMES.map((g) => (
              <button key={g.id} type="button" className="lg-service-item" onClick={() => openGameMenu(g)}>
                <div className="lg-service-icon">{g.tag}</div>
                <span>{g.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {activeSubmenu?.startsWith('ppob:') && (
        <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 17 }}>{currentPpob.label}</div>
            <button type="button" className="lg-link-btn" onClick={() => setActiveSubmenu(null)}>
              ‹ Kembali
            </button>
          </div>

          <input
            className="lg-input"
            value={ppobTarget}
            onChange={(e) => {
              setPpobTarget(e.target.value);
              if (errorText) setErrorText('');
            }}
            placeholder={currentPpob.placeholder}
          />

          <div className="lg-pack-grid">
            {currentPpob.packs.map((pack) => {
              const active = selectedPack?.id === pack.id;
              return (
                <button
                  key={pack.id}
                  type="button"
                  className={`lg-pack-card ${active ? 'is-selected' : ''}`}
                  onClick={() => setSelectedPack(pack)}
                >
                  {pack.promo && <span className="lg-promo-tag">{pack.promo}</span>}
                  <div style={{ fontWeight: 800, fontSize: 15 }}>{pack.title}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--lg-muted)' }}>{pack.validity}</div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--lg-blue)', marginTop: 4 }}>
                    {formatIDR(pack.price)}
                  </div>
                </button>
              );
            })}
          </div>

          {errorText && <div style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600 }}>{errorText}</div>}

          <button
            type="button"
            className="lg-btn-primary"
            onClick={() =>
              prepareConfirm({
                kind: currentPpob.kind,
                rawTarget: ppobTarget,
                label: currentPpob.label,
                category: 'ppob',
                detail: `${selectedPack.title} (${selectedPack.validity})`,
                baseAmount: selectedPack.price,
                note: `${currentPpob.label} ${selectedPack.title}`,
              })
            }
          >
            Cek & Lanjutkan • {formatIDR(selectedPack.price)}
          </button>
        </section>
      )}

      {activeSubmenu === 'ewallet' && (
        <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 17 }}>{walletProvider.name}</div>
            <button type="button" className="lg-link-btn" onClick={() => setActiveSubmenu(null)}>
              ‹ Kembali
            </button>
          </div>

          <input
            className="lg-input"
            type="tel"
            value={walletPhone}
            onChange={(e) => {
              setWalletPhone(e.target.value);
              if (errorText) setErrorText('');
            }}
            placeholder={`Nomor HP akun ${walletProvider.shortName}`}
          />

          <div className="lg-preset-grid">
            {EWALLET_PRESETS.map((val) => (
              <button
                key={val}
                type="button"
                className={`lg-preset-btn ${Number(walletAmount) === val ? 'is-active' : ''}`}
                onClick={() => setWalletAmount(val)}
              >
                {`${val / 1000}rb`}
              </button>
            ))}
          </div>

          <input
            className="lg-input"
            type="number"
            min="10000"
            value={walletAmount}
            onChange={(e) => setWalletAmount(e.target.value)}
            placeholder="Nominal kustom (IDR)"
          />

          {errorText && <div style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600 }}>{errorText}</div>}

          <button
            type="button"
            className="lg-btn-primary"
            onClick={() =>
              prepareConfirm({
                kind: 'ewallet',
                rawTarget: walletPhone,
                label: `Isi ${walletProvider.shortName}`,
                category: 'ewallet',
                detail: `Saldo ${walletProvider.shortName} Instan`,
                baseAmount: Number(walletAmount || 0),
                note: `Isi Saldo ${walletProvider.shortName}`,
              })
            }
          >
            Cek & Lanjutkan • {formatIDR(Number(walletAmount || 0))}
          </button>
        </section>
      )}

      {activeSubmenu === 'games' && (
        <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 17 }}>VersePay Game • {selectedGame.name}</div>
            <button type="button" className="lg-link-btn" onClick={() => setActiveSubmenu(null)}>
              ‹ Kembali
            </button>
          </div>

          <div className="lg-chip-row">
            <button
              type="button"
              className={`lg-chip ${gameTab === 'diamond' ? 'is-active' : ''}`}
              onClick={() => {
                setGameTab('diamond');
                setSelectedGamePack(selectedGame.diamond[0]);
              }}
            >
              Diamond / Robux
            </button>
            <button
              type="button"
              className={`lg-chip ${gameTab === 'membership' ? 'is-active' : ''}`}
              onClick={() => {
                setGameTab('membership');
                setSelectedGamePack(selectedGame.membership[0]);
              }}
            >
              Membership
            </button>
          </div>

          <input
            className="lg-input"
            value={gameUid}
            onChange={(e) => {
              setGameUid(e.target.value);
              if (errorText) setErrorText('');
            }}
            placeholder={`Masukkan User ID / Zone ID ${selectedGame.name}`}
          />

          <div className="lg-pack-grid">
            {gamePacks.map((pack) => {
              const active = selectedGamePack?.id === pack.id;
              return (
                <button
                  key={pack.id}
                  type="button"
                  className={`lg-pack-card ${active ? 'is-selected' : ''}`}
                  onClick={() => setSelectedGamePack(pack)}
                >
                  {pack.promo && <span className="lg-promo-tag">{pack.promo}</span>}
                  <div style={{ fontWeight: 800, fontSize: 14.5 }}>{pack.title}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--lg-muted)' }}>{pack.validity}</div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--lg-blue)', marginTop: 4 }}>
                    {formatIDR(pack.price)}
                  </div>
                </button>
              );
            })}
          </div>

          {errorText && <div style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600 }}>{errorText}</div>}

          <button
            type="button"
            className="lg-btn-primary"
            onClick={() =>
              prepareConfirm({
                kind: 'game',
                rawTarget: gameUid,
                label: selectedGame.name,
                category: 'game',
                detail: `${selectedGamePack.title} (${selectedGamePack.validity})`,
                baseAmount: selectedGamePack.price,
                note: `Voucher ${selectedGame.name} ${selectedGamePack.title}`,
              })
            }
          >
            Cek & Lanjutkan • {formatIDR(selectedGamePack.price)}
          </button>
        </section>
      )}

      {confirmSheet && (
        <div className="lg-sheet-backdrop" onClick={() => setConfirmSheet(null)}>
          <div className="lg-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="lg-sheet-handle" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{confirmSheet.title}</div>
              <div className="lg-inset-list">
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Akun / Tujuan</span>
                  <strong>{confirmSheet.accountName}</strong>
                </div>
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Status</span>
                  <strong style={{ color: 'var(--lg-teal)' }}>{confirmSheet.status}</strong>
                </div>
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Paket</span>
                  <strong>{confirmSheet.detail}</strong>
                </div>
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Biaya Admin</span>
                  <strong>{formatIDR(confirmSheet.adminFee)}</strong>
                </div>
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Total Bayar</span>
                  <strong style={{ color: 'var(--lg-blue)' }}>{formatIDR(confirmSheet.amount)}</strong>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button type="button" className="lg-btn-secondary" onClick={() => setConfirmSheet(null)}>
                  Batal
                </button>
                <button type="button" className="lg-btn-primary" onClick={executePay}>
                  Lanjut PIN
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
