import React, { useMemo, useState } from 'react';

function formatIDR(amount = 0) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function HistoryView({ transactions = [] }) {
  const [direction, setDirection] = useState('ALL'); // ALL | IN | OUT
  const [range, setRange] = useState('ALL'); // ALL | 7D | 30D
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const now = Date.now();
    return transactions.filter((tx) => {
      if (direction === 'IN' && tx.amount < 0) return false;
      if (direction === 'OUT' && tx.amount >= 0) return false;

      if (range !== 'ALL' && tx.createdAt) {
        const ts = new Date(tx.createdAt).getTime();
        const days = range === '7D' ? 7 : 30;
        if (now - ts > days * 86400000) return false;
      }

      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${tx.title || ''} ${tx.counterparty || ''} ${tx.type || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, direction, range, query]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <h1 className="lg-large-title">History</h1>
        <p className="lg-subtitle">Riwayat transaksi berdasarkan arah dan tanggal</p>
      </div>

      <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <input
          className="lg-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari merchant, penerima, atau catatan..."
        />

        <div className="lg-chip-row">
          {[
            { id: 'ALL', label: 'Semua' },
            { id: 'IN', label: 'Masuk' },
            { id: 'OUT', label: 'Keluar' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              className={`lg-chip ${direction === c.id ? 'is-active' : ''}`}
              onClick={() => setDirection(c.id)}
            >
              {c.label}
            </button>
          ))}
          {[
            { id: 'ALL', label: 'Semua Tanggal' },
            { id: '7D', label: '7 Hari' },
            { id: '30D', label: '30 Hari' },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              className={`lg-chip ${range === r.id ? 'is-active' : ''}`}
              onClick={() => setRange(r.id)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </section>

      <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column' }}>
        {filtered.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--lg-muted)', padding: '12px 0' }}>
            Tidak ada transaksi yang cocok dengan filter.
          </div>
        ) : (
          filtered.map((tx) => (
            <div
              key={tx.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                padding: '12px 0',
                borderBottom: '1px solid var(--lg-hairline)',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{tx.title}</div>
                <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>
                  {tx.counterparty} • {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString('id-ID') : 'Hari ini'}
                </div>
              </div>
              <div
                style={{
                  fontWeight: 800,
                  fontSize: 14,
                  color: tx.amount >= 0 ? 'var(--lg-teal)' : 'var(--lg-text)',
                  whiteSpace: 'nowrap',
                }}
              >
                {tx.amount >= 0 ? `+${formatIDR(tx.amount)}` : `-${formatIDR(Math.abs(tx.amount))}`}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
