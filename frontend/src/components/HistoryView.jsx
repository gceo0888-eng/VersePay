import React, { useEffect, useMemo, useState } from 'react';
import { formatIDR } from '../utils/versePayFormat';

function formatDateID(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Baru saja';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function HistoryView({
  transactions = [],
  initialTx = null,
  onClearInitialTx,
  onRepeatTransaction,
  onDetailVisibilityChange,
  onNotice,
}) {
  const [filter, setFilter] = useState('all');
  const [selectedTx, setSelectedTx] = useState(initialTx);

  useEffect(() => {
    if (initialTx) {
      setSelectedTx(initialTx);
    }
  }, [initialTx]);

  useEffect(() => {
    onDetailVisibilityChange?.(Boolean(selectedTx));
  }, [selectedTx, onDetailVisibilityChange]);

  useEffect(() => {
    return () => {
      onDetailVisibilityChange?.(false);
    };
  }, [onDetailVisibilityChange]);

  const filtered = useMemo(() => {
    if (filter === 'in') return transactions.filter((t) => Number(t.amount) >= 0);
    if (filter === 'out') return transactions.filter((t) => Number(t.amount) < 0);
    return transactions;
  }, [transactions, filter]);

  function closeDetail() {
    setSelectedTx(null);
    onClearInitialTx?.();
    onDetailVisibilityChange?.(false);
  }

  if (selectedTx) {
    const isCredit = Number(selectedTx.amount) >= 0;
    const absAmount = Math.abs(Number(selectedTx.amount || 0));
    const fee = Number(selectedTx.adminFee || 0);
    const baseAmount = Math.max(0, absAmount - fee);
    const typeLabel = isCredit ? 'TOP UP / MASUK' : 'PEMBAYARAN / KELUAR';
    const methodLabel =
      selectedTx.authMethod === 'qris'
        ? 'QRIS'
        : isCredit
          ? 'QRIS Top-Up'
          : 'Transfer';

    async function handleCopyId() {
      try {
        await navigator.clipboard?.writeText(selectedTx.id);
        onNotice?.(`Ref ${selectedTx.id} disalin`);
      } catch {
        onNotice?.(`Ref: ${selectedTx.id}`);
      }
    }

    async function handleShareReceipt() {
      const text = [
        'VersePay • Rincian Transaksi',
        'Status: Selesai',
        `Nominal: ${isCredit ? '+' : '-'}${formatIDR(absAmount)}`,
        `Layanan: ${selectedTx.title || 'Transaksi'}`,
        `Tujuan: ${selectedTx.counterparty || 'VersePay'}`,
        `Metode: ${methodLabel}`,
        `Ref: ${selectedTx.id}`,
      ].join('\n');

      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({ title: 'Struk VersePay', text });
          return;
        } catch {
          // Fallback ke clipboard
        }
      }
      try {
        await navigator.clipboard?.writeText(text);
        onNotice?.('Ringkasan struk disalin');
      } catch {
        onNotice?.('Struk siap dibagikan');
      }
    }

    return (
      <div className="lg-view-enter">
        <div className="lg-detail-topbar">
          <button type="button" className="lg-back-pill" onClick={closeDetail}>
            ← Kembali
          </button>
          <div style={{ fontWeight: 800, fontSize: 16 }}>Rincian Transaksi</div>
          <button type="button" className="lg-link-btn" onClick={handleCopyId}>
            Salin Ref
          </button>
        </div>

        <section className="vp-receipt-card">
          <div className="vp-receipt-banner">
            <span className="vp-receipt-brand">VERSEPAY</span>
            <span className="vp-receipt-status-pill">✓ Selesai</span>
          </div>

          <div className="vp-receipt-hero">
            <div
              className="vp-receipt-amount"
              style={{ color: isCredit ? '#0d9488' : '#0066e3' }}
            >
              {isCredit ? `+${formatIDR(absAmount)}` : `-${formatIDR(absAmount)}`}
            </div>
            <div className="vp-receipt-title">{selectedTx.title || 'Transaksi'}</div>
            <div className="vp-receipt-sub">{selectedTx.counterparty || 'VersePay Sandbox'}</div>
            <span className="vp-receipt-type-chip">{typeLabel}</span>
          </div>

          <div className="vp-receipt-summary">
            <div className="vp-receipt-total-row">
              <span>Total Bayar</span>
              <strong>{formatIDR(absAmount)}</strong>
            </div>
            <div className="vp-receipt-kv">
              <span>Nominal Dasar</span>
              <strong>{formatIDR(baseAmount)}</strong>
            </div>
            <div className="vp-receipt-kv">
              <span>Biaya Admin</span>
              <strong>{fee === 0 ? 'Gratis' : formatIDR(fee)}</strong>
            </div>
            <div className="vp-receipt-kv">
              <span>Metode Pembayaran</span>
              <strong>{methodLabel}</strong>
            </div>
          </div>

          <div className="vp-receipt-divider" />

          <div className="vp-receipt-meta">
            <div className="vp-receipt-kv">
              <span>Status</span>
              <strong style={{ color: '#0d9488' }}>Selesai</strong>
            </div>
            <div className="vp-receipt-kv">
              <span>ID / Ref</span>
              <button type="button" className="vp-receipt-id-btn" onClick={handleCopyId}>
                {selectedTx.id}
              </button>
            </div>
            <div className="vp-receipt-kv">
              <span>Waktu</span>
              <strong>{formatDateID(selectedTx.createdAt)}</strong>
            </div>
          </div>

          <div className="vp-receipt-actions">
            <button type="button" className="lg-btn-secondary" onClick={handleShareReceipt}>
              Bagikan Struk
            </button>
            <button type="button" className="lg-btn-secondary" onClick={handleCopyId}>
              Salin Ref
            </button>
            {!isCredit && (
              <button
                type="button"
                className="lg-btn-primary"
                onClick={() => {
                  const target = selectedTx;
                  closeDetail();
                  onRepeatTransaction?.({
                    recipient: target.counterparty,
                    amount: absAmount,
                    baseAmount,
                    adminFee: fee,
                    note: target.title || 'Transaksi Ulang',
                    source: target.category || 'history',
                  });
                }}
              >
                Transaksi Ulang
              </button>
            )}
          </div>
        </section>

        <button type="button" className="lg-btn-secondary" onClick={closeDetail}>
          Lihat Riwayat
        </button>
      </div>
    );
  }

  return (
    <div className="lg-view-enter">
      <div>
        <h1 className="lg-large-title">History</h1>
        <p className="lg-subtitle">Catatan mutasi masuk dan keluar VersePay</p>
      </div>

      <div className="lg-chip-row">
        <button
          type="button"
          className={`lg-chip ${filter === 'all' ? 'is-active' : ''}`}
          onClick={() => setFilter('all')}
        >
          Semua
        </button>
        <button
          type="button"
          className={`lg-chip ${filter === 'in' ? 'is-active' : ''}`}
          onClick={() => setFilter('in')}
        >
          Masuk
        </button>
        <button
          type="button"
          className={`lg-chip ${filter === 'out' ? 'is-active' : ''}`}
          onClick={() => setFilter('out')}
        >
          Keluar
        </button>
      </div>

      <section className="lg-inset-list">
        {filtered.length === 0 ? (
          <div className="lg-row" style={{ color: 'var(--lg-muted)' }}>
            Belum ada riwayat pada filter ini.
          </div>
        ) : (
          filtered.map((tx) => {
            const isCredit = Number(tx.amount) >= 0;
            return (
              <button
                key={tx.id}
                type="button"
                className="lg-row"
                onClick={() => setSelectedTx(tx)}
              >
                <div>
                  <div style={{ fontWeight: 700 }}>{tx.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>
                    {tx.counterparty} • {formatDateID(tx.createdAt)}
                  </div>
                </div>
                <div
                  style={{
                    fontWeight: 800,
                    color: isCredit ? 'var(--lg-teal)' : 'var(--lg-text)',
                  }}
                >
                  {isCredit ? `+${formatIDR(Math.abs(tx.amount))}` : `-${formatIDR(Math.abs(tx.amount))}`}
                </div>
              </button>
            );
          })
        )}
      </section>
    </div>
  );
}
