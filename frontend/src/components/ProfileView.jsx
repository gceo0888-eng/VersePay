import React, { useState } from 'react';

export default function ProfileView({
  wallet,
  pin = '123456',
  biometricEnabled = true,
  notificationsEnabled = true,
  language = 'id',
  onUpdateProfile,
  onChangePin,
  onToggleBiometric,
  onToggleNotifications,
  onChangeLanguage,
  onLogout,
  onNotice,
}) {
  const [activeSheet, setActiveSheet] = useState(null); // 'kyc' | 'pin' | 'lang' | 'about' | 'logout' | null
  const [ownerInput, setOwnerInput] = useState(wallet?.owner || 'Pengguna VersePay');
  const [phoneInput, setPhoneInput] = useState(wallet?.phone || '+6281234567890');
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');

  function openPinSheet() {
    setOldPin('');
    setNewPin('');
    setConfirmPin('');
    setPinError('');
    setActiveSheet('pin');
  }

  function handleSaveKyc(e) {
    e.preventDefault();
    onUpdateProfile?.({
      owner: ownerInput.trim() || 'Pengguna VersePay',
      phone: phoneInput.trim() || '+6281234567890',
    });
    setActiveSheet(null);
  }

  function handleSubmitPin(e) {
    e.preventDefault();
    if (oldPin !== pin) {
      setPinError('PIN lama tidak sesuai.');
      return;
    }
    if (!/^\d{6}$/.test(newPin)) {
      setPinError('PIN baru harus 6 digit angka.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('Konfirmasi PIN baru tidak sama.');
      return;
    }
    onChangePin?.(newPin);
    setActiveSheet(null);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <h1 className="lg-large-title">Profile</h1>
        <p className="lg-subtitle">Pengaturan akun, keamanan, dan preferensi VersePay</p>
      </div>

      <section className="lg-surface" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 999,
            background: 'var(--lg-blue)',
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            fontWeight: 800,
            fontSize: 18,
            flexShrink: 0,
          }}
        >
          VP
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 17 }}>{wallet?.owner || 'Pengguna VersePay'}</div>
          <div style={{ fontSize: 12.5, color: 'var(--lg-muted)' }}>
            {wallet?.phone || '+6281234567890'} • ID {wallet?.walletId || 'VP-8820-9012'}
          </div>
        </div>
      </section>

      <div className="lg-group-label">Akun & Keamanan</div>
      <section className="lg-inset-list">
        <button
          type="button"
          className="lg-row"
          onClick={() => {
            setOwnerInput(wallet?.owner || 'Pengguna VersePay');
            setPhoneInput(wallet?.phone || '+6281234567890');
            setActiveSheet('kyc');
          }}
        >
          <span>Detail Identitas & KYC</span>
          <span style={{ color: 'var(--lg-teal)', fontWeight: 700 }}>
            {wallet?.kycStatus || 'Terverifikasi'} ›
          </span>
        </button>

        <button type="button" className="lg-row" onClick={openPinSheet}>
          <span>Ubah PIN Transaksi</span>
          <span style={{ color: 'var(--lg-muted)' }}>›</span>
        </button>

        <div className="lg-row">
          <span>Kunci Biometrik / Face ID</span>
          <input
            type="checkbox"
            checked={Boolean(biometricEnabled)}
            onChange={(e) => {
              onToggleBiometric?.(e.target.checked);
              onNotice?.(e.target.checked ? 'Biometrik / Face ID aktif' : 'Biometrik / Face ID nonaktif');
            }}
            style={{ width: 18, height: 18, accentColor: 'var(--lg-blue)', cursor: 'pointer' }}
          />
        </div>
      </section>

      <div className="lg-group-label">Preferensi Aplikasi</div>
      <section className="lg-inset-list">
        <div className="lg-row">
          <span>Notifikasi Transaksi</span>
          <input
            type="checkbox"
            checked={Boolean(notificationsEnabled)}
            onChange={(e) => {
              onToggleNotifications?.(e.target.checked);
              onNotice?.(e.target.checked ? 'Notifikasi transaksi aktif' : 'Notifikasi transaksi dimatikan');
            }}
            style={{ width: 18, height: 18, accentColor: 'var(--lg-blue)', cursor: 'pointer' }}
          />
        </div>

        <button type="button" className="lg-row" onClick={() => setActiveSheet('lang')}>
          <span>Bahasa</span>
          <span style={{ color: 'var(--lg-muted)' }}>
            {language === 'en' ? 'English' : 'Bahasa Indonesia'} ›
          </span>
        </button>

        <button type="button" className="lg-row" onClick={() => setActiveSheet('about')}>
          <span>Tentang Aplikasi</span>
          <span style={{ color: 'var(--lg-muted)' }}>v1.0 ›</span>
        </button>
      </section>

      <div className="lg-group-label">Sesi</div>
      <section className="lg-inset-list">
        <button
          type="button"
          className="lg-row"
          style={{ color: '#dc2626', fontWeight: 700 }}
          onClick={() => setActiveSheet('logout')}
        >
          <span>Logout</span>
          <span>›</span>
        </button>
      </section>

      {/* Ruang kerja Detail Identitas & KYC */}
      {activeSheet === 'kyc' && (
        <div className="lg-sheet-backdrop" onClick={() => setActiveSheet(null)}>
          <form className="lg-sheet" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveKyc}>
            <div className="lg-sheet-handle" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>Detail Identitas & KYC</div>
              <div style={{ fontSize: 12.5, color: 'var(--lg-teal)', fontWeight: 700 }}>
                Status: {wallet?.kycStatus || 'Terverifikasi'}
              </div>
              <input
                className="lg-input"
                value={ownerInput}
                onChange={(e) => setOwnerInput(e.target.value)}
                placeholder="Nama lengkap"
              />
              <input
                className="lg-input"
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Nomor HP terdaftar"
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button type="button" className="lg-btn-secondary" onClick={() => setActiveSheet(null)}>
                  Batal
                </button>
                <button type="submit" className="lg-btn-primary">
                  Simpan Profil
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Ruang kerja Ubah PIN Transaksi */}
      {activeSheet === 'pin' && (
        <div className="lg-sheet-backdrop" onClick={() => setActiveSheet(null)}>
          <form className="lg-sheet" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmitPin}>
            <div className="lg-sheet-handle" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>Ubah PIN Transaksi</div>
              <input
                className="lg-input"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={oldPin}
                onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ''))}
                placeholder="PIN lama (6 digit)"
              />
              <input
                className="lg-input"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="PIN baru (6 digit)"
              />
              <input
                className="lg-input"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Ulangi PIN baru"
              />
              {pinError && <div style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600 }}>{pinError}</div>}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button type="button" className="lg-btn-secondary" onClick={() => setActiveSheet(null)}>
                  Batal
                </button>
                <button type="submit" className="lg-btn-primary">
                  Simpan PIN
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Ruang kerja Bahasa */}
      {activeSheet === 'lang' && (
        <div className="lg-sheet-backdrop" onClick={() => setActiveSheet(null)}>
          <div className="lg-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="lg-sheet-handle" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>Pilih Bahasa</div>
              {[
                { id: 'id', label: 'Bahasa Indonesia' },
                { id: 'en', label: 'English' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="lg-surface"
                  style={{
                    textAlign: 'left',
                    fontWeight: 700,
                    borderColor: language === opt.id ? 'var(--lg-blue)' : 'var(--lg-border)',
                  }}
                  onClick={() => {
                    onChangeLanguage?.(opt.id);
                    setActiveSheet(null);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Ruang kerja Tentang Aplikasi */}
      {activeSheet === 'about' && (
        <div className="lg-sheet-backdrop" onClick={() => setActiveSheet(null)}>
          <div className="lg-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="lg-sheet-handle" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>Tentang VersePay</div>
              <div className="lg-inset-list">
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Versi</span>
                  <strong>v1.0 Demo</strong>
                </div>
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Wallet ID</span>
                  <strong>{wallet?.walletId || 'VP-8820-9012'}</strong>
                </div>
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Keamanan</span>
                  <strong>PIN 6-Digit & Biometrik</strong>
                </div>
              </div>
              <button type="button" className="lg-btn-primary" onClick={() => setActiveSheet(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Konfirmasi Logout */}
      {activeSheet === 'logout' && (
        <div className="lg-sheet-backdrop" onClick={() => setActiveSheet(null)}>
          <div className="lg-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="lg-sheet-handle" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>Logout dari VersePay?</div>
              <div style={{ fontSize: 13, color: 'var(--lg-muted)' }}>
                Sesi akan kembali ke layar depan e-wallet. Saldo dan riwayat tetap tersimpan di perangkat.
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button type="button" className="lg-btn-secondary" onClick={() => setActiveSheet(null)}>
                  Batal
                </button>
                <button
                  type="button"
                  className="lg-btn-primary"
                  style={{ background: '#dc2626' }}
                  onClick={() => {
                    setActiveSheet(null);
                    onLogout?.();
                  }}
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
