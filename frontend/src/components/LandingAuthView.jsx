import React, { useState } from 'react';
import { formatIDR } from '../utils/versePayFormat';

export default function LandingAuthView({ wallet, onLogin }) {
  const [owner, setOwner] = useState(wallet?.owner || 'Pengguna VersePay');
  const [phone, setPhone] = useState(wallet?.phone || '+6281234567890');

  function handleEnter(e) {
    e.preventDefault();
    onLogin?.({
      owner: owner.trim() || 'Pengguna VersePay',
      phone: phone.trim() || '+6281234567890',
    });
  }

  return (
    <div className="lg-view-enter" style={{ paddingTop: 18 }}>
      <section className="lg-balance-card" style={{ padding: 24 }}>
        <div style={{ fontSize: 12, letterSpacing: '0.08em', opacity: 0.85, fontWeight: 700 }}>
          VERSEPAY WALLET
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: '8px 0 6px' }}>
          Dompet Digital & Pembayaran Instan
        </h1>
        <p style={{ fontSize: 13.5, opacity: 0.9, margin: 0, lineHeight: 1.5 }}>
          Transfer saldo, QRIS dua mode, PPOB, e-wallet, dan voucher game dengan PIN 6-digit serta biometrik.
        </p>

        <div
          style={{
            marginTop: 18,
            padding: 14,
            borderRadius: 18,
            background: 'rgba(255,255,255,0.16)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: 11.5, opacity: 0.85 }}>Saldo Tersimpan ({wallet?.walletId})</div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{formatIDR(wallet?.balance || 0)}</div>
          </div>
          <span className="lg-receipt-badge" style={{ background: '#ffffff', color: 'var(--lg-blue)' }}>
            SIAP MASUK
          </span>
        </div>
      </section>

      <form className="lg-surface" onSubmit={handleEnter} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontWeight: 800, fontSize: 16 }}>Masuk ke Akun VersePay</div>
        <input
          className="lg-input"
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
          placeholder="Nama pengguna"
        />
        <input
          className="lg-input"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Nomor HP"
        />
        <button type="submit" className="lg-btn-primary">
          Masuk ke VersePay
        </button>
      </form>
    </div>
  );
}
