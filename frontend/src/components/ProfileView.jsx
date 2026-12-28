import React, { useState } from 'react';

export default function ProfileView({ wallet, onResetDemo, onNotice }) {
  const [biometric, setBiometric] = useState(true);
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [language, setLanguage] = useState('Bahasa Indonesia');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <h1 className="lg-large-title">Profile</h1>
        <p className="lg-subtitle">Pengaturan akun, keamanan, dan preferensi VersePay</p>
      </div>

      <section className="lg-surface" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 999,
            background: 'linear-gradient(135deg, #003e9b, #00a3e0)',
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
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: 16 }}>{wallet.owner || 'Pengguna VersePay'}</div>
          <div style={{ fontSize: 12.5, color: 'var(--lg-muted)' }}>
            {wallet.phone || '+6281234567890'} • ID {wallet.walletId}
          </div>
        </div>
      </section>

      <div>
        <div className="lg-group-label">Akun & Keamanan</div>
        <div className="lg-inset-list">
          <button
            type="button"
            className="lg-row"
            onClick={() => onNotice?.('Informasi akun terverifikasi (Demo)')}
          >
            <span>Detail Identitas & KYC</span>
            <span style={{ color: 'var(--lg-muted)' }}>Terverifikasi ›</span>
          </button>
          <button
            type="button"
            className="lg-row"
            onClick={() => onNotice?.('Pengaturan PIN 6 digit siap di mode demo')}
          >
            <span>Ubah PIN Transaksi</span>
            <span style={{ color: 'var(--lg-muted)' }}>›</span>
          </button>
          <div className="lg-row">
            <span>Kunci Biometrik / Face ID</span>
            <input
              type="checkbox"
              checked={biometric}
              onChange={(e) => setBiometric(e.target.checked)}
              aria-label="Kunci Biometrik"
            />
          </div>
        </div>
      </div>

      <div>
        <div className="lg-group-label">Preferensi Aplikasi</div>
        <div className="lg-inset-list">
          <div className="lg-row">
            <span>Notifikasi Transaksi</span>
            <input
              type="checkbox"
              checked={notifEnabled}
              onChange={(e) => setNotifEnabled(e.target.checked)}
              aria-label="Notifikasi Transaksi"
            />
          </div>
          <button
            type="button"
            className="lg-row"
            onClick={() => {
              const next = language === 'Bahasa Indonesia' ? 'English' : 'Bahasa Indonesia';
              setLanguage(next);
              onNotice?.(`Bahasa diubah ke ${next}`);
            }}
          >
            <span>Bahasa</span>
            <span style={{ color: 'var(--lg-muted)' }}>{language} ›</span>
          </button>
          <button
            type="button"
            className="lg-row"
            onClick={() => onNotice?.('VersePay v1.0 (iOS Frosted Liquid Glass)')}
          >
            <span>Tentang Aplikasi</span>
            <span style={{ color: 'var(--lg-muted)' }}>v1.0 ›</span>
          </button>
        </div>
      </div>

      <div>
        <div className="lg-group-label">Sesi & Sandbox</div>
        <div className="lg-inset-list">
          <button type="button" className="lg-row" onClick={onResetDemo}>
            <span style={{ color: '#b91c1c', fontWeight: 700 }}>Reset Data Demo Lokal</span>
            <span style={{ color: '#b91c1c' }}>›</span>
          </button>
        </div>
      </div>
    </div>
  );
}
