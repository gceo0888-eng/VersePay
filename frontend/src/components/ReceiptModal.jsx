import React from 'react';

function formatIDR(amount = 0) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function ReceiptModal({ receipt, onClose, onViewHistory }) {
  if (!receipt) return null;

  return (
    <div className="lg-sheet-backdrop" style={{ zIndex: 95 }} onClick={onClose}>
      <div className="lg-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="lg-sheet-handle" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ textAlign: 'center' }}>
            <div className="lg-receipt-badge">BERHASIL</div>
            <div style={{ fontWeight: 800, fontSize: 20, marginTop: 8 }}>Struk Digital VersePay</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--lg-blue)', marginTop: 4 }}>
              -{formatIDR(receipt.amount)}
            </div>
          </div>

          <div className="lg-inset-list">
            <div className="lg-row">
              <span style={{ color: 'var(--lg-muted)' }}>ID Transaksi</span>
              <strong>{receipt.id}</strong>
            </div>
            <div className="lg-row">
              <span style={{ color: 'var(--lg-muted)' }}>Layanan</span>
              <strong>{receipt.note}</strong>
            </div>
            <div className="lg-row">
              <span style={{ color: 'var(--lg-muted)' }}>Tujuan</span>
              <strong>{receipt.recipient}</strong>
            </div>
            <div className="lg-row">
              <span style={{ color: 'var(--lg-muted)' }}>Verifikasi</span>
              <strong>{receipt.authMethod === 'biometric' ? 'Biometrik' : 'PIN 6-Digit'}</strong>
            </div>
            <div className="lg-row">
              <span style={{ color: 'var(--lg-muted)' }}>Waktu</span>
              <strong>{new Date(receipt.createdAt).toLocaleString('id-ID')}</strong>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className="lg-btn-secondary"
              onClick={() => {
                onClose?.();
                onViewHistory?.();
              }}
            >
              Lihat Riwayat
            </button>
            <button type="button" className="lg-btn-primary" onClick={onClose}>
              Selesai
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
