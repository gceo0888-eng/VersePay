import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';
import { MAX_WALLET_BALANCE } from '../utils/walletLimits';

function normalizePhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '+6281234567891';
  if (digits.startsWith('0')) return `+62${digits.slice(1)}`;
  return `+${digits}`;
}

function ChevronRight() {
  return (
    <svg
      className="vp-chevron"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      aria-hidden="true"
    >
      <path d="M7.5 4.5L13 10l-5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ToggleSwitch({ checked, label, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      className={`vp-switch ${checked ? 'is-on' : ''}`}
      onClick={() => onChange?.(!checked)}
    >
      <span className="vp-switch-thumb" />
    </button>
  );
}

function ProfileModal({ open, title, subtitle, onClose, children }) {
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
      className="lg-sheet-backdrop vp-modal-center-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className="lg-sheet vp-modal-center-sheet vp-profile-modal-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lg-sheet-handle" />
        <div className="vp-modal-head">
          <div>
            <div className="vp-modal-title">{title}</div>
            {subtitle && <div className="vp-modal-sub">{subtitle}</div>}
          </div>
          <button type="button" className="lg-back-pill" onClick={onClose}>
            Tutup
          </button>
        </div>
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
  onOpenTopUp,
  onSubMenuChange,
  onLogout,
  onNotice,
}) {
  const [subPage, setSubPage] = useState('main'); // 'main' | 'info'
  const [activeModal, setActiveModal] = useState(null);

  const normalizedPhone = normalizePhone(wallet?.phone);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [ownerDraft, setOwnerDraft] = useState(wallet?.owner || 'Pengguna 7891');
  const [phoneDraft, setPhoneDraft] = useState(normalizedPhone);
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState('Laki-laki');

  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [favorites, setFavorites] = useState([
    { id: 'fav-1', name: 'Pulsa & Paket Data', target: '081234567891' },
    { id: 'fav-2', name: 'Token Listrik PLN', target: '52091184721' },
    { id: 'fav-3', name: 'Free Fire UID', target: '104928374' },
  ]);
  const [favInput, setFavInput] = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    setOwnerDraft(wallet?.owner || 'Pengguna 7891');
    setPhoneDraft(normalizePhone(wallet?.phone));
  }, [wallet?.owner, wallet?.phone]);

  useEffect(() => {
    onSubMenuChange?.(subPage !== 'main');
    return () => onSubMenuChange?.(false);
  }, [subPage, onSubMenuChange]);

  useEffect(() => {
    return () => {
      if (avatarUrl && avatarUrl.startsWith('blob:')) {
        URL.revokeObjectURL(avatarUrl);
      }
    };
  }, [avatarUrl]);

  function handlePickAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (avatarUrl && avatarUrl.startsWith('blob:')) {
      URL.revokeObjectURL(avatarUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setAvatarUrl(nextUrl);
    onNotice?.('Foto profil diperbarui');
  }

  function handleSaveInfo(e) {
    e.preventDefault();
    const cleanOwner = ownerDraft.trim() || 'Pengguna VersePay';
    const cleanPhone = normalizePhone(phoneDraft);
    onUpdateProfile?.({ owner: cleanOwner, phone: cleanPhone });
    setSubPage('main');
  }

  function handleSavePin(e) {
    e.preventDefault();
    if (oldPin !== String(pin)) {
      onNotice?.('PIN lama tidak sesuai');
      return;
    }
    if (!/^\d{6}$/.test(newPin)) {
      onNotice?.('PIN baru harus 6 digit angka');
      return;
    }
    onChangePin?.(newPin);
    setOldPin('');
    setNewPin('');
    setActiveModal(null);
  }

  function handleAddFavorite(e) {
    e.preventDefault();
    const clean = favInput.trim();
    if (!clean) return;
    setFavorites((prev) => [
      { id: `fav-${Date.now()}`, name: 'Nomor Favorit', target: clean },
      ...prev,
    ]);
    setFavInput('');
    onNotice?.('Nomor ditambahkan ke Daftar Favorit');
  }

  async function handleCopyReferral() {
    const code = 'VP-REF-7891';
    try {
      await navigator.clipboard?.writeText(code);
      onNotice?.(`Kode referral ${code} disalin`);
    } catch {
      onNotice?.(`Kode referral: ${code}`);
    }
  }

  if (subPage === 'info') {
    return (
      <div className="lg-view-enter vp-profile-page">
        <div className="vp-ref-topbar">
          <button
            type="button"
            className="vp-ref-back-btn"
            aria-label="Kembali"
            onClick={() => setSubPage('main')}
          >
            ←
          </button>
          <div className="vp-ref-topbar-title">Informasi Saya</div>
          <span style={{ width: 32 }} />
        </div>

        <form onSubmit={handleSaveInfo} className="lg-surface vp-info-form">
          <div className="vp-info-avatar-wrap">
            <div className="vp-info-avatar">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Foto profil VersePay" />
              ) : (
                <span>VP</span>
              )}
              <button
                type="button"
                className="vp-info-avatar-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                Pilih Gambar
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handlePickAvatar}
            />
          </div>

          <label className="vp-field-group">
            <span>Nomor Telepon Utama</span>
            <input
              type="tel"
              className="lg-input"
              value={phoneDraft}
              onChange={(e) => setPhoneDraft(normalizePhone(e.target.value))}
            />
          </label>

          <label className="vp-field-group">
            <span>Nama Pengguna</span>
            <input
              type="text"
              className="lg-input"
              value={ownerDraft}
              onChange={(e) => setOwnerDraft(e.target.value)}
            />
          </label>

          <label className="vp-field-group">
            <span>Tanggal Lahir</span>
            <input
              type="date"
              className="lg-input"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />
          </label>

          <label className="vp-field-group">
            <span>Jenis Kelamin</span>
            <select
              className="lg-input"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            >
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
          </label>

          <button type="submit" className="lg-btn-primary vp-info-save-btn">
            SIMPAN
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="lg-view-enter vp-profile-page">
      <section className="vp-ref-hero">
        <div className="vp-ref-hero-top">
          <div className="vp-ref-avatar" aria-hidden="true">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar VersePay" />
            ) : (
              <span>VP</span>
            )}
          </div>
          <div className="vp-ref-hero-meta">
            <div className="vp-ref-name">{wallet?.owner || 'Pengguna 7891'}</div>
            <div className="vp-ref-phone">Nomor : {normalizedPhone}</div>
            <span className="vp-ref-status">Status Akun : Aktif</span>
          </div>
        </div>

        <div className="vp-ref-balance-card">
          <div>
            <div className="vp-ref-balance-label">Saldo Anda</div>
            <div className="vp-ref-balance-value">
              {formatIDR(Number(wallet?.balance || 0))}
            </div>
          </div>
          <button
            type="button"
            className="vp-ref-topup-btn"
            onClick={() => onOpenTopUp?.()}
          >
            Isi Saldo
          </button>
        </div>
      </section>

      <div className="vp-section-label">General</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row vp-ref-row" onClick={() => setSubPage('info')}>
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">ID</span>
            <span>
              <div className="vp-ref-row-title">Detail Akun</div>
              <div className="vp-ref-row-sub">Informasi detail akun kamu</div>
            </span>
          </span>
          <ChevronRight />
        </button>

        <button type="button" className="lg-row vp-ref-row" onClick={() => setActiveModal('favorites')}>
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">★</span>
            <span>
              <div className="vp-ref-row-title">Daftar Favorit</div>
              <div className="vp-ref-row-sub">Nomor &amp; layanan yang sering dipakai</div>
            </span>
          </span>
          <ChevronRight />
        </button>

        <button type="button" className="lg-row vp-ref-row" onClick={() => setActiveModal('referral')}>
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">RF</span>
            <span>
              <div className="vp-ref-row-title">Program Referral</div>
              <div className="vp-ref-row-sub">Ajak teman pakai VersePay</div>
            </span>
          </span>
          <ChevronRight />
        </button>
      </section>

      <div className="vp-section-label">Atur &amp; Keamanan</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row vp-ref-row" onClick={() => setActiveModal('pin')}>
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">PIN</span>
            <span>
              <div className="vp-ref-row-title">Ganti PIN</div>
              <div className="vp-ref-row-sub">Menu ganti PIN transaksi Anda</div>
            </span>
          </span>
          <ChevronRight />
        </button>

        <div className="lg-row vp-ref-row vp-row--static">
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">BIO</span>
            <span>
              <div className="vp-ref-row-title">Kunci Biometrik</div>
              <div className="vp-ref-row-sub">Verifikasi cepat saat transaksi</div>
            </span>
          </span>
          <ToggleSwitch
            checked={biometricEnabled}
            label="Kunci Biometrik"
            onChange={(val) => {
              onToggleBiometric?.(val);
              onNotice?.(val ? 'Biometrik aktif' : 'Biometrik nonaktif');
            }}
          />
        </div>

        <div className="lg-row vp-ref-row vp-row--static">
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">NTF</span>
            <span>
              <div className="vp-ref-row-title">Notifikasi Transaksi</div>
              <div className="vp-ref-row-sub">Info mutasi masuk &amp; keluar</div>
            </span>
          </span>
          <ToggleSwitch
            checked={notificationsEnabled}
            label="Notifikasi Transaksi"
            onChange={(val) => {
              onToggleNotifications?.(val);
              onNotice?.(val ? 'Notifikasi aktif' : 'Notifikasi nonaktif');
            }}
          />
        </div>

        <button
          type="button"
          className="lg-row vp-ref-row"
          onClick={() => onChangeLanguage?.(language === 'id' ? 'en' : 'id')}
        >
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">IDN</span>
            <span>
              <div className="vp-ref-row-title">Bahasa</div>
              <div className="vp-ref-row-sub">
                {language === 'en' ? 'English' : 'Bahasa Indonesia'}
              </div>
            </span>
          </span>
          <ChevronRight />
        </button>
      </section>

      <div className="vp-section-label">Akun</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row vp-ref-row" onClick={() => setActiveModal('privacy')}>
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">PV</span>
            <span>
              <div className="vp-ref-row-title">Privacy Policy</div>
              <div className="vp-ref-row-sub">Kebijakan privasi &amp; batas saldo {formatIDR(MAX_WALLET_BALANCE)}</div>
            </span>
          </span>
          <ChevronRight />
        </button>
      </section>

      <div className="vp-section-label">Lainnya</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row vp-ref-row" onClick={() => onLogout?.()}>
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon vp-ref-icon--danger">OUT</span>
            <span>
              <div className="vp-ref-row-title vp-logout-text">Logout Akun</div>
              <div className="vp-ref-row-sub">Keluar dari akun Anda</div>
            </span>
          </span>
          <ChevronRight />
        </button>
      </section>

      <footer className="vp-legal-footer">
        <button type="button" className="vp-legal-link" onClick={() => setActiveModal('terms')}>
          Syarat &amp; Ketentuan
        </button>
        <span aria-hidden="true">•</span>
        <button type="button" className="vp-legal-link" onClick={() => setActiveModal('privacy')}>
          Kebijakan Privasi
        </button>
      </footer>

      <ProfileModal
        open={activeModal === 'favorites'}
        title="Daftar Favorit"
        subtitle="Simpan nomor tujuan untuk akses cepat"
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={handleAddFavorite} className="vp-modal-form">
          <input
            type="tel"
            className="lg-input"
            placeholder="Tambah nomor HP (contoh: 081234567890)"
            value={favInput}
            onChange={(e) => setFavInput(e.target.value)}
          />
          <button type="submit" className="lg-btn-primary">
            Simpan Favorit
          </button>
        </form>
        <div className="lg-inset-list">
          {favorites.map((item) => (
            <div key={item.id} className="lg-row vp-row--static">
              <div>
                <div style={{ fontWeight: 700 }}>{item.name}</div>
                <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>{item.target}</div>
              </div>
            </div>
          ))}
        </div>
      </ProfileModal>

      <ProfileModal
        open={activeModal === 'referral'}
        title="Program Referral"
        subtitle="Bagikan kode undangan VersePay"
        onClose={() => setActiveModal(null)}
      >
        <div className="vp-help-copy">
          Ajak teman mendaftar dan bertransaksi menggunakan nomor aktif di VersePay.
        </div>
        <div className="vp-qr-id-box" style={{ textAlign: 'center' }}>
          VP-REF-7891
        </div>
        <button type="button" className="lg-btn-primary" onClick={handleCopyReferral}>
          Salin Kode Referral
        </button>
      </ProfileModal>

      <ProfileModal
        open={activeModal === 'pin'}
        title="Ganti PIN"
        subtitle="Masukkan PIN lama dan PIN baru (6 digit)"
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={handleSavePin} className="vp-modal-form">
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            className="lg-input"
            placeholder="PIN lama"
            value={oldPin}
            onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ''))}
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            className="lg-input"
            placeholder="PIN baru (6 digit)"
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
          />
          <button type="submit" className="lg-btn-primary">
            Perbarui PIN
          </button>
        </form>
      </ProfileModal>

      <ProfileModal
        open={activeModal === 'privacy'}
        title="Privacy Policy"
        subtitle="Kebijakan privasi VersePay"
        onClose={() => setActiveModal(null)}
      >
        <div className="vp-help-copy">
          VersePay menjaga keamanan nomor telepon, PIN, dan riwayat transaksi Anda. Batas saldo maksimal akun adalah {formatIDR(MAX_WALLET_BALANCE)}.
        </div>
      </ProfileModal>

      <ProfileModal
        open={activeModal === 'terms'}
        title="Syarat & Ketentuan"
        subtitle="Ketentuan penggunaan VersePay"
        onClose={() => setActiveModal(null)}
      >
        <div className="vp-help-copy">
          Seluruh transfer menggunakan nomor tujuan yang valid dan tunduk pada verifikasi PIN atau biometrik.
        </div>
      </ProfileModal>
    </div>
  );
}
