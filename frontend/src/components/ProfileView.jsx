import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

function SheetPortal({ open, onClose, children }) {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="lg-sheet-backdrop vp-profile-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="lg-sheet vp-profile-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="lg-sheet-handle" />
        {children}
      </div>
    </div>,
    document.body
  );
}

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
  const [activeSheet, setActiveSheet] = useState(null); // 'kyc' | 'pin' | 'about' | 'logout' | null
  const [ownerInput, setOwnerInput] = useState(wallet?.owner || '');
  const [phoneInput, setPhoneInput] = useState(wallet?.phone || '');
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setOwnerInput(wallet?.owner || '');
    setPhoneInput(wallet?.phone || '');
  }, [wallet?.owner, wallet?.phone]);

  function openSheet(name) {
    setFormError('');
    setOldPin('');
    setNewPin('');
    setConfirmPin('');
    setActiveSheet(name);
  }

  function closeSheet() {
    setFormError('');
    setActiveSheet(null);
  }

  function handleSaveKyc(e) {
    e.preventDefault();
    const cleanOwner = ownerInput.trim();
    const cleanPhone = phoneInput.replace(/\D/g, '');
    if (cleanOwner.length < 2) {
      setFormError('Nama minimal 2 karakter.');
      return;
    }
    if (cleanPhone.length < 8) {
      setFormError('Nomor HP tidak valid.');
      return;
    }
    onUpdateProfile?.({ owner: cleanOwner, phone: cleanPhone });
    closeSheet();
  }

  function handleSavePin(e) {
    e.preventDefault();
    if (oldPin !== String(pin)) {
      setFormError('PIN lama tidak sesuai.');
      return;
    }
    if (!/^\d{6}$/.test(newPin)) {
      setFormError('PIN baru harus 6 digit angka.');
      return;
    }
    if (newPin !== confirmPin) {
      setFormError('Konfirmasi PIN baru tidak sama.');
      return;
    }
    onChangePin?.(newPin);
    closeSheet();
  }

  return (
    <div className="lg-view-enter">
      <div>
        <h1 className="lg-large-title">Profile</h1>
        <p className="lg-subtitle">Pengaturan akun, keamanan, dan preferensi VersePay</p>
      </div>

      <section className="lg-surface" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: 18,
            background: 'var(--lg-card-grad)',
            color: '#fff',
            fontWeight: 800,
            fontSize: 18,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          VP
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 17 }}>{wallet?.owner || 'Pengguna 3211'}</div>
          <div style={{ fontSize: 12.5, color: 'var(--lg-muted)' }}>
            +{wallet?.phone || '6289876543211'} • ID {wallet?.walletId || 'VP-8820-9012'}
          </div>
        </div>
      </section>

      <div className="lg-group-label">Akun &amp; Keamanan</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row" onClick={() => openSheet('kyc')}>
          <span>Detail Identitas &amp; KYC</span>
          <span style={{ color: 'var(--lg-teal)', fontWeight: 700 }}>Terverifikasi ›</span>
        </button>
        <button type="button" className="lg-row" onClick={() => openSheet('pin')}>
          <span>Ubah PIN Transaksi</span>
          <span style={{ color: 'var(--lg-muted)' }}>›</span>
        </button>
        <label className="lg-row" style={{ cursor: 'pointer' }}>
          <span>Kunci Biometrik / Face ID</span>
          <input
            type="checkbox"
            checked={Boolean(biometricEnabled)}
            onChange={(e) => {
              onToggleBiometric?.(e.target.checked);
              onNotice?.(e.target.checked ? 'Biometrik aktif' : 'Biometrik nonaktif');
            }}
          />
        </label>
      </section>

      <div className="lg-group-label">Preferensi Aplikasi</div>
      <section className="lg-inset-list">
        <label className="lg-row" style={{ cursor: 'pointer' }}>
          <span>Notifikasi Transaksi</span>
          <input
            type="checkbox"
            checked={Boolean(notificationsEnabled)}
            onChange={(e) => {
              onToggleNotifications?.(e.target.checked);
              onNotice?.(e.target.checked ? 'Notifikasi aktif' : 'Notifikasi dimatikan');
            }}
          />
        </label>
        <button
          type="button"
          className="lg-row"
          onClick={() => onChangeLanguage?.(language === 'id' ? 'en' : 'id')}
        >
          <span>Bahasa</span>
          <span style={{ color: 'var(--lg-muted)', fontWeight: 600 }}>
            {language === 'en' ? 'English ›' : 'Bahasa Indonesia ›'}
          </span>
        </button>
        <button type="button" className="lg-row" onClick={() => openSheet('about')}>
          <span>Tentang Aplikasi</span>
          <span style={{ color: 'var(--lg-muted)' }}>v1.0 ›</span>
        </button>
      </section>

      <section className="lg-inset-list" style={{ marginTop: 10 }}>
        <button type="button" className="lg-row" onClick={() => openSheet('logout')}>
          <span style={{ color: '#dc2626', fontWeight: 700 }}>Logout</span>
          <span style={{ color: '#dc2626' }}>›</span>
        </button>
      </section>

      <SheetPortal open={activeSheet === 'kyc'} onClose={closeSheet}>
        <form onSubmit={handleSaveKyc} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Detail Identitas &amp; KYC</div>
          <input
            type="text"
            className="lg-input"
            placeholder="Nama lengkap"
            value={ownerInput}
            onChange={(e) => setOwnerInput(e.target.value)}
          />
          <input
            type="tel"
            className="lg-input"
            placeholder="Nomor HP"
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
          />
          {formError && <div className="lg-dana-error">{formError}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 4 }}>
            <button type="button" className="lg-btn-secondary" onClick={closeSheet}>
              Batal
            </button>
            <button type="submit" className="lg-btn-primary">
              Simpan
            </button>
          </div>
        </form>
      </SheetPortal>

      <SheetPortal open={activeSheet === 'pin'} onClose={closeSheet}>
        <form onSubmit={handleSavePin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Ubah PIN Transaksi</div>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            className="lg-input"
            placeholder="PIN lama (6 digit)"
            value={oldPin}
            onChange={(e) => setOldPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            className="lg-input"
            placeholder="PIN baru (6 digit)"
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            className="lg-input"
            placeholder="Ulangi PIN baru"
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          />
          {formError && <div className="lg-dana-error">{formError}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 4 }}>
            <button type="button" className="lg-btn-secondary" onClick={closeSheet}>
              Batal
            </button>
            <button type="submit" className="lg-btn-primary">
              Simpan PIN
            </button>
          </div>
        </form>
      </SheetPortal>

      <SheetPortal open={activeSheet === 'about'} onClose={closeSheet}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Tentang VersePay</div>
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
              <strong>PIN 6-Digit &amp; Biometrik</strong>
            </div>
          </div>
          <button type="button" className="lg-btn-primary" onClick={closeSheet}>
            Tutup
          </button>
        </div>
      </SheetPortal>

      <SheetPortal open={activeSheet === 'logout'} onClose={closeSheet}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Logout dari VersePay?</div>
          <div style={{ fontSize: 13.5, color: 'var(--lg-muted)', lineHeight: 1.45 }}>
            Sesi akan kembali ke layar depan e-wallet. Saldo dan riwayat tetap tersimpan di perangkat.
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 8 }}>
            <button type="button" className="lg-btn-secondary" onClick={closeSheet}>
              Batal
            </button>
            <button
              type="button"
              className="lg-btn-primary"
              style={{ background: '#dc2626' }}
              onClick={() => {
                closeSheet();
                onLogout?.();
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </SheetPortal>
    </div>
  );
}
