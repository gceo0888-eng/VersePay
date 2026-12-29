import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';
import { MAX_WALLET_BALANCE } from '../utils/walletLimits';

const DAILY_PEER_TRANSFER_LIMIT = 1000000;

const FAQ_ITEMS = [
  {
    q: 'Bagaimana cara menerima transfer sesama VersePay?',
    a: 'Buka QR Profil Saya di kartu profil atau bagikan ID dompet Anda (misalnya VP-8820-9012) kepada pengirim.',
  },
  {
    q: 'Apakah bisa tarik tunai ke bank atau kartu eksternal?',
    a: 'Tidak. VersePay berjalan sebagai closed e-wallet sehingga saldo dan transfer hanya berlaku antar akun VersePay.',
  },
  {
    q: 'Mengapa top-up tertahan di Rp 2.000.000?',
    a: 'Batas saldo maksimal akun adalah Rp 2.000.000. Gunakan saldo untuk pembayaran atau transfer sesama pengguna terlebih dahulu.',
  },
];

function normalizePhone(rawPhone) {
  const trimmed = String(rawPhone || '').trim();
  if (!trimmed) return '+6281234567891';
  const withoutPlus = trimmed.replace(/^\++/, '');
  return `+${withoutPlus}`;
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
  onLogout,
  onNotice,
}) {
  const [activeModal, setActiveModal] = useState(null);
  const [ownerDraft, setOwnerDraft] = useState(wallet?.owner || 'Pengguna 7891');
  const [phoneDraft, setPhoneDraft] = useState(normalizePhone(wallet?.phone));
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [reportCategory, setReportCategory] = useState('Transfer Sesama Pengguna');
  const [reportNote, setReportNote] = useState('');
  const [sessions, setSessions] = useState([
    {
      id: 'sess-current',
      device: 'Perangkat Ini • Browser Mobile',
      location: 'Jakarta, Indonesia',
      status: 'Aktif sekarang',
      current: true,
    },
    {
      id: 'sess-web',
      device: 'VersePay Web Preview',
      location: 'Sesi Sandbox Vercel',
      status: 'Terakhir aktif 2 jam lalu',
      current: false,
    },
  ]);

  const walletId = wallet?.walletId || 'VP-8820-9012';
  const normalizedPhone = normalizePhone(wallet?.phone);
  const qrPayload = `VERSEPAY|PEER|${walletId}|${normalizedPhone}`;
  const qrMatrix = useMemo(() => buildQrMatrix(qrPayload), [qrPayload]);

  useEffect(() => {
    setOwnerDraft(wallet?.owner || 'Pengguna 7891');
    setPhoneDraft(normalizePhone(wallet?.phone));
  }, [wallet?.owner, wallet?.phone]);

  async function handleCopyWalletId() {
    try {
      await navigator.clipboard?.writeText(walletId);
      onNotice?.(`ID ${walletId} disalin`);
    } catch {
      onNotice?.(`ID: ${walletId}`);
    }
  }

  function handleSaveKyc(e) {
    e.preventDefault();
    const cleanOwner = ownerDraft.trim() || 'Pengguna VersePay';
    const cleanPhone = normalizePhone(phoneDraft);
    onUpdateProfile?.({ owner: cleanOwner, phone: cleanPhone });
    setActiveModal(null);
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

  function handleLogoutOtherSessions() {
    setSessions((prev) => prev.filter((item) => item.current));
    onNotice?.('Semua sesi perangkat lain telah dikeluarkan');
  }

  function handleSubmitReport(e) {
    e.preventDefault();
    if (!reportNote.trim()) {
      onNotice?.('Tuliskan ringkasan kendala transaksi terlebih dahulu');
      return;
    }
    setReportNote('');
    setActiveModal(null);
    onNotice?.('Laporan masalah transaksi terkirim ke tim VersePay');
  }

  return (
    <div className="lg-view-enter vp-profile-page">
      <div>
        <h1 className="lg-large-title">Profile</h1>
        <p className="lg-subtitle">Pengaturan akun, keamanan, dan preferensi VersePay</p>
      </div>

      <section className="lg-surface vp-profile-hero">
        <div className="vp-profile-avatar" aria-hidden="true">
          VP
        </div>
        <div className="vp-profile-meta">
          <div className="vp-profile-name">{wallet?.owner || 'Pengguna 7891'}</div>
          <div className="vp-profile-sub">
            {normalizedPhone} • ID {walletId}
          </div>
          <span className="vp-closed-pill">Closed E-Wallet • Sesama Pengguna</span>
        </div>
        <button
          type="button"
          className="vp-profile-qr-btn"
          aria-label="QR Profil Saya"
          onClick={() => setActiveModal('qr')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" />
            <rect x="7" y="7" width="4" height="4" rx="0.8" />
            <rect x="13" y="7" width="4" height="4" rx="0.8" />
            <rect x="7" y="13" width="4" height="4" rx="0.8" />
            <path d="M14 14h3v3h-3z" />
          </svg>
          <span>QR Saya</span>
        </button>
      </section>

      <div className="vp-section-label">Akun &amp; Keamanan</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row" onClick={() => setActiveModal('kyc')}>
          <span className="vp-row-label">Detail Identitas &amp; KYC</span>
          <span className="vp-row-right">
            <span className="vp-row-value vp-row-value--accent">Terverifikasi</span>
            <ChevronRight />
          </span>
        </button>

        <div className="vp-tier-strip" onClick={() => setActiveModal('tier')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setActiveModal('tier')}>
          <div className="vp-tier-top">
            <span className="vp-tier-badge">VersePay Verified</span>
            <span className="vp-tier-link">Rincian Limit</span>
          </div>
          <div className="vp-tier-details">
            Maks. Saldo {formatIDR(MAX_WALLET_BALANCE)} • Limit Transfer Harian {formatIDR(DAILY_PEER_TRANSFER_LIMIT)}
          </div>
        </div>

        <button type="button" className="lg-row" onClick={() => setActiveModal('pin')}>
          <span className="vp-row-label">Ubah PIN Transaksi</span>
          <span className="vp-row-right">
            <ChevronRight />
          </span>
        </button>

        <button type="button" className="lg-row" onClick={() => setActiveModal('devices')}>
          <span className="vp-row-label">Perangkat Terhubung</span>
          <span className="vp-row-right">
            <span className="vp-row-value">{sessions.length} Sesi</span>
            <ChevronRight />
          </span>
        </button>

        <div className="lg-row vp-row--static">
          <span className="vp-row-label">Kunci Biometrik / Face ID</span>
          <span className="vp-row-right">
            <ToggleSwitch
              checked={biometricEnabled}
              label="Kunci Biometrik / Face ID"
              onChange={(nextVal) => {
                onToggleBiometric?.(nextVal);
                onNotice?.(nextVal ? 'Kunci biometrik aktif' : 'Kunci biometrik nonaktif');
              }}
            />
          </span>
        </div>
      </section>

      <div className="vp-section-label">Preferensi Aplikasi</div>
      <section className="lg-inset-list">
        <div className="lg-row vp-row--static">
          <span className="vp-row-label">Notifikasi Transaksi</span>
          <span className="vp-row-right">
            <ToggleSwitch
              checked={notificationsEnabled}
              label="Notifikasi Transaksi"
              onChange={(nextVal) => {
                onToggleNotifications?.(nextVal);
                onNotice?.(nextVal ? 'Notifikasi transaksi aktif' : 'Notifikasi transaksi dimatikan');
              }}
            />
          </span>
        </div>

        <button
          type="button"
          className="lg-row"
          onClick={() => {
            const nextLang = language === 'id' ? 'en' : 'id';
            onChangeLanguage?.(nextLang);
          }}
        >
          <span className="vp-row-label">Bahasa</span>
          <span className="vp-row-right">
            <span className="vp-row-value">
              {language === 'en' ? 'English' : 'Bahasa Indonesia'}
            </span>
            <ChevronRight />
          </span>
        </button>

        <button type="button" className="lg-row" onClick={() => setActiveModal('about')}>
          <span className="vp-row-label">Tentang Aplikasi</span>
          <span className="vp-row-right">
            <span className="vp-row-value">v1.0</span>
            <ChevronRight />
          </span>
        </button>
      </section>

      <div className="vp-section-label">Pusat Bantuan &amp; FAQ</div>
      <section className="lg-inset-list">
        <button type="button" className="lg-row" onClick={() => setActiveModal('faq')}>
          <span className="vp-row-label">Pusat Bantuan / FAQ</span>
          <span className="vp-row-right">
            <ChevronRight />
          </span>
        </button>

        <button type="button" className="lg-row" onClick={() => setActiveModal('report')}>
          <span className="vp-row-label">Laporkan Masalah Transaksi</span>
          <span className="vp-row-right">
            <ChevronRight />
          </span>
        </button>
      </section>

      <section className="lg-inset-list vp-logout-card">
        <button type="button" className="lg-row vp-logout-row" onClick={() => onLogout?.()}>
          <span className="vp-logout-text">Logout</span>
          <span className="vp-row-right">
            <ChevronRight />
          </span>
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
        open={activeModal === 'qr'}
        title="QR Profil Saya"
        subtitle="Tunjukkan QR atau ID untuk menerima transfer sesama VersePay"
        onClose={() => setActiveModal(null)}
      >
        <div className="vp-qr-modal-body">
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
          <div className="vp-qr-id-box">{walletId}</div>
          <button type="button" className="lg-btn-primary" style={{ width: '100%' }} onClick={handleCopyWalletId}>
            Salin ID {walletId}
          </button>
        </div>
      </ProfileModal>

      <ProfileModal
        open={activeModal === 'kyc'}
        title="Detail Identitas & KYC"
        subtitle="Data akun tertutup VersePay"
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={handleSaveKyc} className="vp-modal-form">
          <input
            type="text"
            className="lg-input"
            placeholder="Nama akun"
            value={ownerDraft}
            onChange={(e) => setOwnerDraft(e.target.value)}
          />
          <input
            type="tel"
            className="lg-input"
            placeholder="+6281234567891"
            value={phoneDraft}
            onChange={(e) => setPhoneDraft(normalizePhone(e.target.value))}
          />
          <button type="submit" className="lg-btn-primary">
            Simpan Perubahan
          </button>
        </form>
      </ProfileModal>

      <ProfileModal
        open={activeModal === 'tier'}
        title="Tier & Limit Akun"
        subtitle="Status VersePay Verified"
        onClose={() => setActiveModal(null)}
      >
        <div className="lg-inset-list">
          <div className="lg-row vp-row--static">
            <span style={{ color: 'var(--lg-muted)' }}>Tier Akun</span>
            <strong>VersePay Verified</strong>
          </div>
          <div className="lg-row vp-row--static">
            <span style={{ color: 'var(--lg-muted)' }}>Batas Saldo Maksimal</span>
            <strong>{formatIDR(MAX_WALLET_BALANCE)}</strong>
          </div>
          <div className="lg-row vp-row--static">
            <span style={{ color: 'var(--lg-muted)' }}>Limit Transfer Harian</span>
            <strong>{formatIDR(DAILY_PEER_TRANSFER_LIMIT)}</strong>
          </div>
          <div className="lg-row vp-row--static">
            <span style={{ color: 'var(--lg-muted)' }}>Jalur Transaksi</span>
            <strong>Sesama VersePay</strong>
          </div>
        </div>
      </ProfileModal>

      <ProfileModal
        open={activeModal === 'pin'}
        title="Ubah PIN Transaksi"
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
        open={activeModal === 'devices'}
        title="Perangkat Terhubung"
        subtitle="Kelola sesi aktif akun VersePay"
        onClose={() => setActiveModal(null)}
      >
        <div className="lg-inset-list">
          {sessions.map((s) => (
            <div key={s.id} className="lg-row vp-row--static">
              <div>
                <div style={{ fontWeight: 700 }}>{s.device}</div>
                <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>
                  {s.location} • {s.status}
                </div>
              </div>
              {s.current && <span className="vp-current-pill">Saat Ini</span>}
            </div>
          ))}
        </div>
        {sessions.some((s) => !s.current) && (
          <button type="button" className="lg-btn-secondary" onClick={handleLogoutOtherSessions}>
            Keluar dari Sesi Lain
          </button>
        )}
      </ProfileModal>

      <ProfileModal
        open={activeModal === 'about'}
        title="Tentang Aplikasi"
        subtitle="VersePay Closed E-Wallet v1.0"
        onClose={() => setActiveModal(null)}
      >
        <div className="vp-help-copy">
          VersePay adalah dompet digital tertutup untuk transaksi QRIS, PPOB, dan transfer antar pengguna VersePay tanpa integrasi rekening bank atau kartu eksternal.
        </div>
      </ProfileModal>

      <ProfileModal
        open={activeModal === 'faq'}
        title="Pusat Bantuan / FAQ"
        subtitle="Pertanyaan umum seputar akun tertutup"
        onClose={() => setActiveModal(null)}
      >
        <div className="vp-faq-list">
          {FAQ_ITEMS.map((item) => (
            <div key={item.q} className="vp-faq-item">
              <div className="vp-faq-q">{item.q}</div>
              <div className="vp-faq-a">{item.a}</div>
            </div>
          ))}
        </div>
      </ProfileModal>

      <ProfileModal
        open={activeModal === 'report'}
        title="Laporkan Masalah Transaksi"
        subtitle="Sampaikan kendala transfer atau QRIS"
        onClose={() => setActiveModal(null)}
      >
        <form onSubmit={handleSubmitReport} className="vp-modal-form">
          <select
            className="lg-input"
            value={reportCategory}
            onChange={(e) => setReportCategory(e.target.value)}
          >
            <option value="Transfer Sesama Pengguna">Transfer Sesama Pengguna</option>
            <option value="Pembayaran QRIS">Pembayaran QRIS</option>
            <option value="Top-Up & Batas Saldo">Top-Up &amp; Batas Saldo</option>
          </select>
          <textarea
            rows={3}
            className="lg-input"
            placeholder="Ceritakan kronologi singkat atau ID transaksi..."
            value={reportNote}
            onChange={(e) => setReportNote(e.target.value)}
          />
          <button type="submit" className="lg-btn-primary">
            Kirim Laporan
          </button>
        </form>
      </ProfileModal>

      <ProfileModal
        open={activeModal === 'terms'}
        title="Syarat & Ketentuan"
        subtitle="Ketentuan penggunaan VersePay"
        onClose={() => setActiveModal(null)}
      >
        <div className="vp-help-copy">
          Penggunaan saldo VersePay tunduk pada batas maksimal {formatIDR(MAX_WALLET_BALANCE)}, limit transfer harian sesama pengguna {formatIDR(DAILY_PEER_TRANSFER_LIMIT)}, serta verifikasi PIN/biometrik sebelum transaksi diproses.
        </div>
      </ProfileModal>

      <ProfileModal
        open={activeModal === 'privacy'}
        title="Kebijakan Privasi"
        subtitle="Perlindungan data & sesi akun"
        onClose={() => setActiveModal(null)}
      >
        <div className="vp-help-copy">
          Informasi profil, nomor telepon, dan riwayat transaksi hanya dipakai untuk menampilkan status dompet serta keamanan sesi dalam lingkungan aplikasi VersePay.
        </div>
      </ProfileModal>
    </div>
  );
}
