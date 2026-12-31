import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';
import { MAX_WALLET_BALANCE } from '../utils/walletLimits';

const PERMANENT_ACCOUNT_ID = 'VP-8820-9012';
const LOCK_STORAGE_KEY = 'versepay_kyc_lock_v1';

function normalizePhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '+6281234567891';
  if (digits.startsWith('0')) return `+62${digits.slice(1)}`;
  return `+${digits}`;
}

function readPersistedLock(phoneKey) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCK_STORAGE_KEY);
    return raw ? JSON.parse(raw)?.[phoneKey] || null : null;
  } catch {
    return null;
  }
}

function writePersistedLock(phoneKey, payload) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(LOCK_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    parsed[phoneKey] = payload;
    window.localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(parsed));
  } catch {}
}

function buildQrMatrix(payload) {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const cells = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inFinder = (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
      let dark = false;
      if (inFinder) {
        const lr = r >= size - 7 ? r - (size - 7) : r;
        const lc = c >= size - 7 ? c - (size - 7) : c;
        dark = lr === 0 || lr === 6 || lc === 0 || lc === 6 || (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
      } else {
        const mix = (hash ^ (r * 37 + c * 17) ^ ((r * c) % 13)) >>> 0;
        dark = mix % 3 === 0;
      }
      cells.push(dark);
    }
  }
  return { size, cells };
}

function LockIcon() {
  return <svg className="vp-lock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>;
}

function ChevronRight() {
  return <svg className="vp-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true"><path d="M7.5 4.5L13 10l-5.5 5.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function ToggleSwitch({ checked, label, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={Boolean(checked)} aria-label={label} className={`vp-switch ${checked ? 'is-on' : ''}`} onClick={() => onChange?.(!checked)}>
      <span className="vp-switch-thumb" />
    </button>
  );
}

function ProfileModal({ open, title, subtitle, onClose, children }) {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="lg-sheet-backdrop vp-modal-center-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="lg-sheet vp-modal-center-sheet vp-profile-modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="lg-sheet-handle" />
        <div className="vp-modal-head">
          <div>
            <div className="vp-modal-title">{title}</div>
            {subtitle && <div className="vp-modal-sub">{subtitle}</div>}
          </div>
          <button type="button" className="lg-back-pill" onClick={onClose}>Tutup</button>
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
  onSubMenuChange,
  onLogout,
  onNotice,
}) {
  const [subPage, setSubPage] = useState('main');
  const [activeModal, setActiveModal] = useState(null);

  const normalizedPhone = normalizePhone(wallet?.phone);
  const accountId = wallet?.walletId || PERMANENT_ACCOUNT_ID;
  const savedName = wallet?.owner || 'Vanz';
  const persistedLock = useMemo(() => readPersistedLock(normalizedPhone), [normalizedPhone]);

  const [avatarUrl, setAvatarUrl] = useState(persistedLock?.avatarUrl || '');
  const [ownerDraft, setOwnerDraft] = useState(savedName);
  const [birthDate, setBirthDate] = useState(persistedLock?.birthDate || '');
  const [gender, setGender] = useState(persistedLock?.gender || 'Laki-laki');
  const [isDemographicsLocked, setIsDemographicsLocked] = useState(Boolean(persistedLock?.birthDate && persistedLock?.locked));

  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [favorites, setFavorites] = useState([
    { id: 'fav-1', name: 'Pulsa & Paket Data', target: '081234567891' },
    { id: 'fav-2', name: 'Token Listrik PLN', target: '52091184721' },
  ]);
  const [favInput, setFavInput] = useState('');
  const fileInputRef = useRef(null);

  const permanentQrisPayload = `VERSEPAY|QRIS|${accountId}|${normalizedPhone}`;
  const qrMatrix = useMemo(() => buildQrMatrix(permanentQrisPayload), [permanentQrisPayload]);

  useEffect(() => { setOwnerDraft(wallet?.owner || 'Vanz'); }, [wallet?.owner]);
  useEffect(() => { onSubMenuChange?.(subPage !== 'main'); return () => onSubMenuChange?.(false); }, [subPage, onSubMenuChange]);

  function handlePickAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setAvatarUrl(dataUrl);
      writePersistedLock(normalizedPhone, { birthDate, gender, locked: isDemographicsLocked, avatarUrl: dataUrl });
      onUpdateProfile?.({ owner: ownerDraft.trim() || savedName, phone: normalizedPhone, avatarUrl: dataUrl });
      onNotice?.('Foto profil diperbarui');
    };
    reader.readAsDataURL(file);
  }

  function handleSaveInfo(e) {
    e.preventDefault();
    const cleanOwner = ownerDraft.trim() || 'Vanz';
    const nextLocked = isDemographicsLocked || Boolean(birthDate.trim());
    setIsDemographicsLocked(nextLocked);
    writePersistedLock(normalizedPhone, { birthDate: birthDate.trim(), gender, locked: nextLocked, avatarUrl });
    onUpdateProfile?.({ owner: cleanOwner, phone: normalizedPhone, birthDate: birthDate.trim(), gender, avatarUrl });
    setSubPage('main');
    onNotice?.('Profil tersimpan');
  }

  function handleSavePin(e) {
    e.preventDefault();
    if (oldPin !== String(pin)) return onNotice?.('PIN lama tidak sesuai');
    if (!/^\d{6}$/.test(newPin)) return onNotice?.('PIN baru harus 6 digit angka');
    onChangePin?.(newPin);
    setOldPin('');
    setNewPin('');
    setActiveModal(null);
  }

  function handleAddFavorite(e) {
    e.preventDefault();
    const clean = favInput.trim();
    if (!clean) return;
    setFavorites((prev) => [{ id: `fav-${Date.now()}`, name: 'Nomor Favorit', target: clean }, ...prev]);
    setFavInput('');
    onNotice?.('Nomor ditambahkan');
  }

  if (subPage === 'info') {
    return (
      <div className="lg-view-enter vp-profile-page">
        <div className="vp-ref-topbar">
          <button type="button" className="vp-ref-back-btn" onClick={() => setSubPage('main')}>←</button>
          <div className="vp-ref-topbar-title">Informasi Saya</div>
          <span style={{ width: 32 }} />
        </div>
        <form onSubmit={handleSaveInfo} className="lg-surface vp-info-form">
          <div className="vp-info-avatar-wrap">
            <div className="vp-info-avatar">
              {avatarUrl ? <img src={avatarUrl} alt="Avatar" /> : <span>VP</span>}
              <button type="button" className="vp-info-avatar-btn" onClick={() => fileInputRef.current?.click()}>Pilih Gambar</button>
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePickAvatar} />
          </div>
          <div className="vp-field-group">
            <span>Nomor Telepon Utama</span>
            <div className="vp-locked-input-wrap">
              <input type="tel" readOnly className="lg-input vp-input--locked" value={normalizedPhone} />
              <LockIcon />
            </div>
          </div>
          <label className="vp-field-group">
            <span>Nama Pengguna</span>
            <input type="text" className="lg-input" value={ownerDraft} onChange={(e) => setOwnerDraft(e.target.value)} />
          </label>
          <div className="vp-field-group">
            <span>Tanggal Lahir</span>
            <div className="vp-locked-input-wrap">
              <input type="date" readOnly={isDemographicsLocked} disabled={isDemographicsLocked} className={`lg-input ${isDemographicsLocked ? 'vp-input--locked' : ''}`} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
              {isDemographicsLocked && <LockIcon />}
            </div>
          </div>
          <div className="vp-field-group">
            <span>Jenis Kelamin</span>
            <div className="vp-locked-input-wrap">
              <select disabled={isDemographicsLocked} className={`lg-input ${isDemographicsLocked ? 'vp-input--locked' : ''}`} value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
              {isDemographicsLocked && <LockIcon />}
            </div>
          </div>
          <button type="submit" className="lg-btn-primary vp-info-save-btn">SIMPAN</button>
        </form>
      </div>
    );
  }

  return (
    <div className="lg-view-enter vp-profile-page">
      <section className="vp-ref-hero">
        <div className="vp-ref-hero-top">
          <div className="vp-ref-avatar">{avatarUrl ? <img src={avatarUrl} alt="Avatar" /> : <span>VP</span>}</div>
          <div>
            <div className="vp-ref-name">{savedName}</div>
            <div className="vp-ref-phone">Nomor : {normalizedPhone}</div>
            <span className="vp-ref-status">Status Akun : Aktif</span>
          </div>
        </div>
      </section>

      <div className="vp-section-label">Umum</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row vp-ref-row" onClick={() => setSubPage('info')}>
          <span className="vp-ref-row-left"><span className="vp-ref-icon">ID</span><span><div className="vp-ref-row-title">Detail Akun</div><div className="vp-ref-row-sub">Informasi detail akun Anda</div></span></span>
          <ChevronRight />
        </button>
        <button type="button" className="lg-row vp-ref-row" onClick={() => setActiveModal('qris')}>
          <span className="vp-ref-row-left"><span className="vp-ref-icon">QR</span><span><div className="vp-ref-row-title">QRIS Saya</div><div className="vp-ref-row-sub">QR permanen • {savedName}</div></span></span>
          <ChevronRight />
        </button>
        <button type="button" className="lg-row vp-ref-row" onClick={() => setActiveModal('favorites')}>
          <span className="vp-ref-row-left"><span className="vp-ref-icon">★</span><span><div className="vp-ref-row-title">Daftar Favorit</div><div className="vp-ref-row-sub">Nomor yang sering dipakai</div></span></span>
          <ChevronRight />
        </button>
      </section>

      <div className="vp-section-label">Atur &amp; Keamanan</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row vp-ref-row" onClick={() => setActiveModal('pin')}>
          <span className="vp-ref-row-left"><span className="vp-ref-icon">PIN</span><span><div className="vp-ref-row-title">Ganti PIN</div><div className="vp-ref-row-sub">PIN transaksi 6 digit</div></span></span>
          <ChevronRight />
        </button>
        <div className="lg-row vp-ref-row vp-row--static">
          <span className="vp-ref-row-left"><span className="vp-ref-icon">BIO</span><span><div className="vp-ref-row-title">Kunci Biometrik</div></span></span>
          <ToggleSwitch checked={biometricEnabled} label="Kunci Biometrik" onChange={onToggleBiometric} />
        </div>
        <div className="lg-row vp-ref-row vp-row--static">
          <span className="vp-ref-row-left"><span className="vp-ref-icon">NOTIF</span><span><div className="vp-ref-row-title">Notifikasi Transaksi</div></span></span>
          <ToggleSwitch checked={notificationsEnabled} label="Notifikasi Transaksi" onChange={onToggleNotifications} />
        </div>
        <button type="button" className="lg-row vp-ref-row" onClick={() => onChangeLanguage?.(language === 'id' ? 'en' : 'id')}>
          <span className="vp-ref-row-left"><span className="vp-ref-icon">IDN</span><span><div className="vp-ref-row-title">Bahasa</div><div className="vp-ref-row-sub">{language === 'en' ? 'English' : 'Bahasa Indonesia'}</div></span></span>
          <ChevronRight />
        </button>
      </section>

      <div className="vp-section-label">Lainnya</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row vp-ref-row" onClick={() => onLogout?.()}>
          <span className="vp-ref-row-left"><span className="vp-ref-icon vp-ref-icon--danger">OUT</span><span><div className="vp-ref-row-title vp-logout-text">Keluar Akun</div></span></span>
          <ChevronRight />
        </button>
      </section>

      <footer className="vp-legal-footer">
        <button type="button" className="vp-legal-link" onClick={() => setActiveModal('privacy')}>
          Kebijakan Privasi ({formatIDR(MAX_WALLET_BALANCE)})
        </button>
      </footer>

      <ProfileModal open={activeModal === 'qris'} title="QRIS Saya" subtitle="Kode QR permanen" onClose={() => setActiveModal(null)}>
        <div className="vp-qris-card">
          <div className="vp-qr-id-box">{accountId}</div>
          <div className="vp-qris-merchant">{savedName}</div>
          <div className="vp-qris-meta">{normalizedPhone}</div>
          <div className="lg-qr-frame">
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${qrMatrix.size}, 9px)`, width: qrMatrix.size * 9, height: qrMatrix.size * 9 }}>
              {qrMatrix.cells.map((dark, idx) => <div key={idx} style={{ width: 9, height: 9, background: dark ? '#0b1324' : '#ffffff' }} />)}
            </div>
            <div className="lg-qr-center-badge">VP</div>
          </div>
          <div className="vp-qris-payload">{permanentQrisPayload}</div>
        </div>
      </ProfileModal>

      <ProfileModal open={activeModal === 'favorites'} title="Daftar Favorit" onClose={() => setActiveModal(null)}>
        <form onSubmit={handleAddFavorite} className="vp-modal-form">
          <input type="tel" className="lg-input" placeholder="Tambah nomor HP" value={favInput} onChange={(e) => setFavInput(e.target.value)} />
          <button type="submit" className="lg-btn-primary">Simpan</button>
        </form>
        <div className="lg-inset-list">
          {favorites.map((item) => <div key={item.id} className="lg-row vp-row--static"><strong>{item.target}</strong></div>)}
        </div>
      </ProfileModal>

      <ProfileModal open={activeModal === 'pin'} title="Ganti PIN" onClose={() => setActiveModal(null)}>
        <form onSubmit={handleSavePin} className="vp-modal-form">
          <input type="password" maxLength={6} className="lg-input" placeholder="PIN lama" value={oldPin} onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ''))} />
          <input type="password" maxLength={6} className="lg-input" placeholder="PIN baru (6 digit)" value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} />
          <button type="submit" className="lg-btn-primary">Perbarui PIN</button>
        </form>
      </ProfileModal>

      <ProfileModal open={activeModal === 'privacy'} title="Kebijakan Privasi" onClose={() => setActiveModal(null)}>
        <div className="vp-help-copy">Batas saldo maksimal akun adalah {formatIDR(MAX_WALLET_BALANCE)}.</div>
      </ProfileModal>
    </div>
  );
}
