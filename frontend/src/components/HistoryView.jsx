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
  onRepeatTransaction,
  onDetailVisibilityChange,
  onNotice,
}) {
  const [filter, setFilter] = useState('all');
  const [selectedTx, setSelectedTx] = useState(null);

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

  if (selectedTx) {
    const isCredit = Number(selectedTx.amount) >= 0;
    const absAmount = Math.abs(Number(selectedTx.amount || 0));
    const fee = Number(selectedTx.adminFee || 0);

    return (
      <div className="lg-view-enter">
        <div className="lg-detail-topbar">
          <button
            type="button"
            className="lg-back-pill"
            onClick={() => {
              setSelectedTx(null);
              onDetailVisibilityChange?.(false);
            }}
          >
            ← Kembali
          </button>
          <div style={{ fontWeight: 800, fontSize: 16 }}>Rincian Transaksi</div>
          <button
            type="button"
            className="lg-link-btn"
            onClick={async () => {
              try {
                await navigator.clipboard?.writeText(selectedTx.id);
                onNotice?.(`ID ${selectedTx.id} disalin`);
              } catch {
                onNotice?.(`ID: ${selectedTx.id}`);
              }
            }}
          >
            Salin ID
          </button>
        </div>

        <section className="lg-surface" style={{ textAlign: 'center', padding: '22px 18px' }}>
          <span className="lg-receipt-badge">Selesai</span>
          <div
            style={{
              fontSize: 30,
              fontWeight: 800,
              marginTop: 10,
              color: isCredit ? 'var(--lg-teal)' : 'var(--lg-blue)',
            }}
          >
            {isCredit ? `+${formatIDR(absAmount)}` : `-${formatIDR(absAmount)}`}
          </div>
          <div style={{ fontWeight: 700, fontSize: 15, marginTop: 4 }}>
            {selectedTx.title || 'Transaksi'}
          </div>
          <div style={{ fontSize: 13, color: 'var(--lg-muted)', marginTop: 2 }}>
            {selectedTx.counterparty || 'VersePay Sandbox'}
          </div>
        </section>

        <div className="lg-group-label">Rincian Transaksi</div>
        <section className="lg-inset-list">
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Status</span>
            <strong style={{ color: 'var(--lg-teal)' }}>Selesai</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Metode</span>
            <strong>{selectedTx.authMethod || 'Saldo VersePay'}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>ID Transaksi</span>
            <strong>{selectedTx.id}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Biaya Admin</span>
            <strong>{formatIDR(fee)}</strong>
          </div>
          <div className="lg-row">
            <span style={{ color: 'var(--lg-muted)' }}>Waktu</span>
            <strong>{formatDateID(selectedTx.createdAt)}</strong>
          </div>
        </section>

        {!isCredit && (
          <button
            type="button"
            className="lg-btn-primary"
            onClick={() => {
              const target = selectedTx;
              setSelectedTx(null);
              onDetailVisibilityChange?.(false);
              onRepeatTransaction?.({
                recipient: target.counterparty,
                amount: absAmount,
                baseAmount: Math.max(0, absAmount - fee),
                adminFee: fee,
                note: target.title || 'Transaksi Ulang',
                source: target.category || 'history',
              });
            }}
          >
            Transaksi Ulang
          </button>
        )}

        <button
          type="button"
          className="lg-btn-secondary"
          onClick={() => {
            setSelectedTx(null);
            onDetailVisibilityChange?.(false);
          }}
        >
          Kembali ke Riwayat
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
