import React, { useMemo, useState } from 'react';
import { formatIDR, normalizeTransaction } from '../utils/versePayFormat';

const FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'in', label: 'Masuk' },
  { id: 'out', label: 'Keluar' },
  { id: 'ppob', label: 'PPOB' },
  { id: 'game', label: 'Game & E-Wallet' },
  { id: 'qris', label: 'QRIS' },
];

function formatDateID(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Baru saja';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusLabel(status) {
  if (status === 'FAILED') return { text: 'Gagal', color: '#dc2626', bg: 'rgba(220,38,38,0.12)' };
  if (status === 'PENDING') return { text: 'Proses', color: '#d97706', bg: 'rgba(217,119,6,0.14)' };
  return { text: 'Berhasil', color: '#059669', bg: 'rgba(5,150,105,0.12)' };
}

export default function HistoryView({ transactions = [], onRepeatTransaction, onNotice }) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedTx, setSelectedTx] = useState(null);

  const normalizedList = useMemo(
    () => (Array.isArray(transactions) ? transactions.map(normalizeTransaction) : []),
    [transactions]
  );

  const summary = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    for (const tx of normalizedList) {
      if (tx.amount >= 0) masuk += tx.amount;
      else keluar += Math.abs(tx.amount);
    }
    return { masuk, keluar };
  }, [normalizedList]);

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return normalizedList.filter((tx) => {
      if (filter === 'in' && tx.amount < 0) return false;
      if (filter === 'out' && tx.amount >= 0) return false;
      if (filter === 'ppob' && tx.category !== 'ppob') return false;
      if (filter === 'game' && !['game', 'ewallet', 'transfer'].includes(tx.category)) return false;
      if (filter === 'qris' && tx.category !== 'qris') return false;

      if (!q) return true;
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.counterparty.toLowerCase().includes(q) ||
        tx.id.toLowerCase().includes(q)
      );
    });
  }, [normalizedList, filter, query]);

  async function handleCopyId(id) {
    try {
      await navigator.clipboard?.writeText(id);
      onNotice?.(`Referensi ${id} disalin`);
    } catch {
      onNotice?.(`Ref: ${id}`);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <h1 className="lg-large-title">Riwayat</h1>
        <p className="lg-subtitle">Catatan mutasi, struk digital, dan pembelian ulang</p>
      </div>

      <section className="lg-surface" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div style={{ background: '#f8fafc', borderRadius: 16, padding: 12, border: '1px solid var(--lg-hairline)' }}>
          <div style={{ fontSize: 11.5, color: 'var(--lg-muted)' }}>Total Masuk</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--lg-teal)', marginTop: 2 }}>
            +{formatIDR(summary.masuk)}
          </div>
        </div>
        <div style={{ background: '#f8fafc', borderRadius: 16, padding: 12, border: '1px solid var(--lg-hairline)' }}>
          <div style={{ fontSize: 11.5, color: 'var(--lg-muted)' }}>Total Keluar</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--lg-text)', marginTop: 2 }}>
            -{formatIDR(summary.keluar)}
          </div>
        </div>
      </section>

      <input
        className="lg-input"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari layanan, tujuan, atau ID transaksi..."
      />

      <div className="lg-chip-row">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`lg-chip ${filter === f.id ? 'is-active' : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <section className="lg-inset-list">
        {filteredList.length === 0 ? (
          <div style={{ padding: 18, fontSize: 13.5, color: 'var(--lg-muted)', textAlign: 'center' }}>
            Tidak ada transaksi yang cocok dengan filter ini.
          </div>
        ) : (
          filteredList.map((tx) => {
            const st = statusLabel(tx.status);
            const isCredit = tx.amount >= 0;
            return (
              <button
                key={tx.id}
                type="button"
                className="lg-row"
                onClick={() => setSelectedTx(tx)}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontWeight: 700, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {tx.title}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        padding: '2px 6px',
                        borderRadius: 999,
                        color: st.color,
                        background: st.bg,
                        flexShrink: 0,
                      }}
                    >
                      {st.text}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--lg-muted)', marginTop: 2 }}>
                    {tx.counterparty} • {formatDateID(tx.createdAt)}
                  </div>
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 14, color: isCredit ? 'var(--lg-teal)' : 'var(--lg-text)' }}>
                    {isCredit ? `+${formatIDR(tx.amount)}` : `-${formatIDR(Math.abs(tx.amount))}`}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--lg-muted)' }}>{tx.id}</div>
                </div>
              </button>
            );
          })
        )}
      </section>

      {selectedTx && (
        <div className="lg-sheet-backdrop" onClick={() => setSelectedTx(null)}>
          <div className="lg-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="lg-sheet-handle" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 18 }}>Detail Transaksi</div>
                  <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>{selectedTx.id}</div>
                </div>
                <button type="button" className="lg-link-btn" onClick={() => handleCopyId(selectedTx.id)}>
                  Salin Ref
                </button>
              </div>

              <div className="lg-inset-list">
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Layanan</span>
                  <strong>{selectedTx.title}</strong>
                </div>
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Tujuan</span>
                  <strong>{selectedTx.counterparty}</strong>
                </div>
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Biaya Admin</span>
                  <strong>{formatIDR(selectedTx.adminFee)}</strong>
                </div>
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Nominal</span>
                  <strong style={{ color: selectedTx.amount >= 0 ? 'var(--lg-teal)' : 'var(--lg-blue)' }}>
                    {selectedTx.amount >= 0
                      ? `+${formatIDR(selectedTx.amount)}`
                      : `-${formatIDR(Math.abs(selectedTx.amount))}`}
                  </strong>
                </div>
                <div className="lg-row">
                  <span style={{ color: 'var(--lg-muted)' }}>Waktu</span>
                  <strong>{formatDateID(selectedTx.createdAt)}</strong>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: selectedTx.amount < 0 ? '1fr 1fr' : '1fr', gap: 8 }}>
                {selectedTx.amount < 0 && (
                  <button
                    type="button"
                    className="lg-btn-primary"
                    onClick={() => {
                      const targetTx = selectedTx;
                      setSelectedTx(null);
                      onRepeatTransaction?.({
                        recipient: targetTx.counterparty,
                        amount: Math.abs(targetTx.amount),
                        note: targetTx.title,
                        source: targetTx.category,
                      });
                    }}
                  >
                    Beli / Kirim Lagi
                  </button>
                )}
                <button type="button" className="lg-btn-secondary" onClick={() => setSelectedTx(null)}>
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
