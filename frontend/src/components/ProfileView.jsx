import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';
import { MAX_WALLET_BALANCE } from '../utils/walletLimits';

const PERMANENT_ACCOUNT_ID = 'VP-8820-9012';
const LOCK_STORAGE_KEY = 'versepay_kyc_lock_v1';
const HIDE_BALANCE_KEY = 'versepay_hide_balance_v1';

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
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.[phoneKey] || null;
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
  } catch {
    // Abaikan jika storage penuh atau diblokir
  }
}

function readLocalHideBalance() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(HIDE_BALANCE_KEY) === '1';
  } catch {
    return false;
  }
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
      const inFinder =
        (r < 7 && c < 7) ||
        (r < 7 && c >= size - 7) ||
        (r >= size - 7 && c < 7);
      let dark = false;
      if (inFinder) {
        const lr = r >= size - 7 ? r - (size - 7) : r;
        const lc = c >= size - 7 ? c - (size - 7) : c;
        dark =
          lr === 0 ||
          lr === 6 ||
          lc === 0 ||
          lc === 6 ||
          (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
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
  return (
    <svg
      className="vp-lock-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function EyeIcon({ hidden }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="17"
      height="17"
      aria-hidden="true"
    >
      <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
      {hidden && <path d="M4 20 20 4" />}
    </svg>
  );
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

function ProfileIcon({ kind }) {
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

  switch (kind) {
    case 'account':
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20a8 8 0 0 1 16 0" />
        </svg>
      );
    case 'qr':
      return (
        <svg {...props}>
          <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" />
          <rect x="7" y="7" width="4" height="4" rx="0.8" />
          <rect x="13" y="7" width="4" height="4" rx="0.8" />
          <rect x="7" y="13" width="4" height="4" rx="0.8" />
          <path d="M14 14h3v3h-3z" />
        </svg>
      );
    case 'star':
      return (
        <svg {...props}>
          <path d="M12 3l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.8 6.1 21l1.2-6.5L2.5 9.9l6.6-.9L12 3z" />
        </svg>
      );
    case 'referral':
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'pin':
      return (
        <svg {...props}>
          <rect x="3" y="11" width="18" height="10" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case 'biometric':
      return (
        <svg {...props}>
          <path d="M12 11v2" />
          <path d="M8.5 14.5a5 5 0 0 1 7 0" />
          <path d="M5.5 11.5a9 9 0 0 1 13 0" />
          <path d="M12 19v-2" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...props}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case 'globe':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3a14.5 14.5 0 0 0 0 18 14.5 14.5 0 0 0 0-18" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...props}>
          <path d="M12 3l7 3v6c0 5-3.2 8.4-7 9.8-3.8-1.4-7-4.8-7-9.8V6l7-3z" />
        </svg>
      );
    case 'logout':
      return (
        <svg {...props}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5" />
          <path d="M21 12H9" />
        </svg>
      );
    default:
      return null;
  }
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
  hideBalance: hideBalanceProp,
  onToggleHideBalance,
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
  const [subPage, setSubPage] = useState('main');
  const [activeModal, setActiveModal] = useState(null);
  const [localHideBalance, setLocalHideBalance] = useState(readLocalHideBalance);

  const isBalanceHidden =
    typeof hideBalanceProp === 'boolean' ? hideBalanceProp : localHideBalance;

  const normalizedPhone = normalizePhone(wallet?.phone);
  const accountId = wallet?.walletId || PERMANENT_ACCOUNT_ID;
  const savedName = wallet?.owner || 'Vanz';

  const persistedLock = useMemo(
    () => readPersistedLock(normalizedPhone),
    [normalizedPhone]
  );

  const [avatarUrl, setAvatarUrl] = useState(persistedLock?.avatarUrl || '');
  const [ownerDraft, setOwnerDraft] = useState(savedName);
  const [birthDate, setBirthDate] = useState(persistedLock?.birthDate || '');
  const [gender, setGender] = useState(persistedLock?.gender || 'Laki-laki');
  const [isDemographicsLocked, setIsDemographicsLocked] = useState(
    Boolean(persistedLock?.birthDate && persistedLock?.locked)
  );

  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [favorites, setFavorites] = useState([
    { id: 'fav-1', name: 'Pulsa & Paket Data', target: '081234567891' },
    { id: 'fav-2', name: 'Token Listrik PLN', target: '52091184721' },
    { id: 'fav-3', name: 'Free Fire UID', target: '104928374' },
  ]);
  const [favInput, setFavInput] = useState('');

  const fileInputRef = useRef(null);

  const permanentQrisPayload = `VERSEPAY|QRIS|${accountId}|${normalizedPhone}`;
  const qrMatrix = useMemo(() => buildQrMatrix(permanentQrisPayload), [permanentQrisPayload]);

  useEffect(() => {
    setOwnerDraft(wallet?.owner || 'Vanz');
  }, [wallet?.owner]);

  useEffect(() => {
    const lockData = readPersistedLock(normalizedPhone);
    if (lockData) {
      setBirthDate(lockData.birthDate || '');
      setGender(lockData.gender || 'Laki-laki');
      setIsDemographicsLocked(Boolean(lockData.birthDate && lockData.locked));
      if (lockData.avatarUrl) {
        setAvatarUrl(lockData.avatarUrl);
      }
    }
  }, [normalizedPhone]);

  useEffect(() => {
    onSubMenuChange?.(subPage !== 'main');
    return () => onSubMenuChange?.(false);
  }, [subPage, onSubMenuChange]);

  function handleToggleBalanceVisibility() {
    if (typeof onToggleHideBalance === 'function') {
      onToggleHideBalance();
      return;
    }
    const next = !localHideBalance;
    setLocalHideBalance(next);
    try {
      window.localStorage.setItem(HIDE_BALANCE_KEY, next ? '1' : '0');
    } catch {
      // Abaikan jika storage diblokir
    }
  }

  function handlePickAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setAvatarUrl(dataUrl);
      writePersistedLock(normalizedPhone, {
        birthDate,
        gender,
        locked: isDemographicsLocked,
        avatarUrl: dataUrl,
      });
      onUpdateProfile?.({
        owner: ownerDraft.trim() || savedName,
        phone: normalizedPhone,
        avatarUrl: dataUrl,
      });
      onNotice?.('Foto profil diperbarui');
    };
    reader.readAsDataURL(file);
  }

  function handleSaveInfo(e) {
    e.preventDefault();
    const cleanOwner = ownerDraft.trim() || 'Vanz';
    const shouldLockNow = Boolean(birthDate.trim());
    const nextLocked = isDemographicsLocked || shouldLockNow;

    setIsDemographicsLocked(nextLocked);
    writePersistedLock(normalizedPhone, {
      birthDate: birthDate.trim(),
      gender,
      locked: nextLocked,
      avatarUrl,
    });

    onUpdateProfile?.({
      owner: cleanOwner,
      phone: normalizedPhone,
      birthDate: birthDate.trim(),
      gender,
      avatarUrl,
    });

    setSubPage('main');
    onNotice?.(
      shouldLockNow && !isDemographicsLocked
        ? 'Profil disimpan. Tanggal Lahir & Jenis Kelamin kini terkunci permanen.'
        : 'Nama & profil VersePay tersimpan'
    );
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

  async function handleCopyAccountId() {
    try {
      await navigator.clipboard?.writeText(accountId);
      onNotice?.(`ID ${accountId} disalin`);
    } catch {
      onNotice?.(`ID: ${accountId}`);
    }
  }

  function handleSaveQrImage() {
    if (typeof document === 'undefined') return;
    const cellPx = 14;
    const pad = 28;
    const sizePx = qrMatrix.size * cellPx + pad * 2;
    const canvas = document.createElement('canvas');
    canvas.width = sizePx;
    canvas.height = sizePx + 74;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    qrMatrix.cells.forEach((dark, idx) => {
      if (!dark) return;
      const r = Math.floor(idx / qrMatrix.size);
      const c = idx % qrMatrix.size;
      ctx.fillStyle = '#0b1324';
      ctx.fillRect(pad + c * cellPx, pad + r * cellPx, cellPx, cellPx);
    });

    const badgeSize = 54;
    const badgeX = (sizePx - badgeSize) / 2;
    const badgeY = (sizePx - badgeSize) / 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(badgeX - 4, badgeY - 4, badgeSize + 8, badgeSize + 8);
    ctx.fillStyle = '#0066e3';
    ctx.fillRect(badgeX, badgeY, badgeSize, badgeSize);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VP', sizePx / 2, sizePx / 2 + 1);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(savedName, sizePx / 2, sizePx + 24);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 14px sans-serif';
    ctx.fillText(`${accountId} • ${normalizedPhone}`, sizePx / 2, sizePx + 50);

    const link = document.createElement('a');
    link.download = `VersePay-QRIS-${accountId}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onNotice?.('Gambar QRIS disimpan');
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

          <div className="vp-field-group">
            <span>Nomor Telepon Utama</span>
            <div className="vp-locked-input-wrap">
              <input
                type="tel"
                readOnly
                aria-readonly="true"
                className="lg-input vp-input--locked"
                value={normalizedPhone}
              />
              <LockIcon />
            </div>
            <span className="vp-field-hint">
              Nomor telepon adalah ID utama akun dan tidak dapat diubah di sini.
            </span>
          </div>

          <label className="vp-field-group">
            <span>Nama Pengguna</span>
            <input
              type="text"
              className="lg-input"
              value={ownerDraft}
              onChange={(e) => setOwnerDraft(e.target.value)}
            />
          </label>

          <div className="vp-field-group">
            <span>Tanggal Lahir</span>
            <div className="vp-locked-input-wrap">
              <input
                type="date"
                readOnly={isDemographicsLocked}
                disabled={isDemographicsLocked}
                aria-readonly={isDemographicsLocked}
                className={`lg-input ${isDemographicsLocked ? 'vp-input--locked' : ''}`}
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
              {isDemographicsLocked && <LockIcon />}
            </div>
            {isDemographicsLocked && (
              <span className="vp-field-hint">
                Tanggal lahir sudah dikunci permanen setelah disimpan.
              </span>
            )}
          </div>

          <div className="vp-field-group">
            <span>Jenis Kelamin</span>
            <div className="vp-locked-input-wrap">
              <select
                disabled={isDemographicsLocked}
                aria-disabled={isDemographicsLocked}
                className={`lg-input ${isDemographicsLocked ? 'vp-input--locked' : ''}`}
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
              {isDemographicsLocked && <LockIcon />}
            </div>
            {isDemographicsLocked && (
              <span className="vp-field-hint">
                Jenis kelamin sudah dikunci permanen mengikuti data KYC.
              </span>
            )}
          </div>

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
            <div className="vp-ref-name">{savedName}</div>
            <div className="vp-ref-phone">Nomor : {normalizedPhone}</div>
            <span className="vp-ref-status">Status Akun : Aktif</span>
          </div>
        </div>

        <div className="vp-ref-balance-card">
          <div>
            <div className="vp-ref-balance-label">Saldo Anda</div>
            <div className="vp-ref-balance-row">
              <span className="vp-ref-balance-value whitespace-nowrap">
                {isBalanceHidden ? 'Rp •••••••' : formatIDR(Number(wallet?.balance || 0))}
              </span>
              <button
                type="button"
                className="vp-eye-btn"
                aria-label={isBalanceHidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
                onClick={handleToggleBalanceVisibility}
              >
                <EyeIcon hidden={isBalanceHidden} />
              </button>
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

      <div className="vp-section-label">Umum</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row vp-ref-row" onClick={() => setSubPage('info')}>
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">
              <ProfileIcon kind="account" />
            </span>
            <span>
              <div className="vp-ref-row-title">Detail Akun</div>
              <div className="vp-ref-row-sub">Informasi detail akun Anda</div>
            </span>
          </span>
          <ChevronRight />
        </button>

        <button type="button" className="lg-row vp-ref-row" onClick={() => setActiveModal('qris')}>
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">
              <ProfileIcon kind="qr" />
            </span>
            <span>
              <div className="vp-ref-row-title">QRIS Saya</div>
              <div className="vp-ref-row-sub">QR permanen • {savedName}</div>
            </span>
          </span>
          <ChevronRight />
        </button>

        <button type="button" className="lg-row vp-ref-row" onClick={() => setActiveModal('favorites')}>
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">
              <ProfileIcon kind="star" />
            </span>
            <span>
              <div className="vp-ref-row-title">Daftar Favorit</div>
              <div className="vp-ref-row-sub">Nomor dan layanan yang sering dipakai</div>
            </span>
          </span>
          <ChevronRight />
        </button>

        <button type="button" className="lg-row vp-ref-row" onClick={() => setActiveModal('referral')}>
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">
              <ProfileIcon kind="referral" />
            </span>
            <span>
              <div className="vp-ref-row-title">Program Referral</div>
              <div className="vp-ref-row-sub">Ajak teman memakai VersePay</div>
            </span>
          </span>
          <ChevronRight />
        </button>
      </section>

      <div className="vp-section-label">Atur &amp; Keamanan</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row vp-ref-row" onClick={() => setActiveModal('pin')}>
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">
              <ProfileIcon kind="pin" />
            </span>
            <span>
              <div className="vp-ref-row-title">Ganti PIN</div>
              <div className="vp-ref-row-sub">Menu ganti PIN transaksi Anda</div>
            </span>
          </span>
          <ChevronRight />
        </button>

        <div className="lg-row vp-ref-row vp-row--static">
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon">
              <ProfileIcon kind="biometric" />
            </span>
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
            <span className="vp-ref-icon">
              <ProfileIcon kind="bell" />
            </span>
            <span>
              <div className="vp-ref-row-title">Notifikasi Transaksi</div>
              <div className="vp-ref-row-sub">Info mutasi masuk dan keluar</div>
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
            <span className="vp-ref-icon">
              <ProfileIcon kind="globe" />
            </span>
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
            <span className="vp-ref-icon">
              <ProfileIcon kind="shield" />
            </span>
            <span>
              <div className="vp-ref-row-title">Kebijakan Privasi</div>
              <div className="vp-ref-row-sub">
                Aturan privasi &amp; batas saldo {formatIDR(MAX_WALLET_BALANCE)}
              </div>
            </span>
          </span>
          <ChevronRight />
        </button>
      </section>

      <div className="vp-section-label">Lainnya</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row vp-ref-row" onClick={() => onLogout?.()}>
          <span className="vp-ref-row-left">
            <span className="vp-ref-icon vp-ref-icon--danger">
              <ProfileIcon kind="logout" />
            </span>
            <span>
              <div className="vp-ref-row-title vp-logout-text">Keluar Akun</div>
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
      </footer>

      <ProfileModal
        open={activeModal === 'qris'}
        title="QRIS Saya"
        subtitle="Kode QR permanen berbasis ID & nomor akun"
        onClose={() => setActiveModal(null)}
      >
        <div className="vp-qris-card">
          <div className="vp-qr-id-box">{accountId}</div>
          <div className="vp-qris-merchant">{savedName}</div>
          <div className="vp-qris-meta">{normalizedPhone}</div>
          <div className="lg-qr-frame">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${qrMatrix.size}, 9px)`,
                gap: 0,
                width: qrMatrix.size * 9,
                height: qrMatrix.size * 9,
              }}
            >
              {qrMatrix.cells.map((dark, idx) => (
                <div
                  key={idx}
                  style={{
                    width: 9,
                    height: 9,
                    background: dark ? '#0b1324' : '#ffffff',
                  }}
                />
              ))}
            </div>
            <div className="lg-qr-center-badge">VP</div>
          </div>
          <div className="vp-qris-payload">{permanentQrisPayload}</div>
          <div className="vp-modal-actions-2" style={{ width: '100%' }}>
            <button type="button" className="lg-btn-secondary" onClick={handleSaveQrImage}>
              Simpan Gambar QR
            </button>
            <button type="button" className="lg-btn-primary" onClick={handleCopyAccountId}>
              Salin ID
            </button>
          </div>
        </div>
      </ProfileModal>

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
        title="Kebijakan Privasi"
        subtitle="Perlindungan data & batas akun VersePay"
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
