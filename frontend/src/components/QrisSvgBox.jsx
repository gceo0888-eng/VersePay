import React, { useMemo } from 'react';

function buildMatrix(seedText, size = 21) {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const cells = [];
  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (isFinder(r, c)) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        if (border || inner) cells.push([r, c]);
        continue;
      }
      hash = (hash * 1664525 + 1013904223) >>> 0;
      if ((hash & 3) === 0) cells.push([r, c]);
    }
  }
  return cells;
}

export default function QrisSvgBox({ payload = 'VERSEPAY|DEMO', amount = 0, label = 'QRIS VERSEPAY' }) {
  const size = 21;
  const cells = useMemo(() => buildMatrix(`${payload}|${amount}`, size), [payload, amount]);

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid rgba(15, 23, 42, 0.1)',
        borderRadius: 22,
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', color: '#0066d6' }}>
        {label}
      </div>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        width="196"
        height="196"
        role="img"
        aria-label="Kode QRIS"
        shapeRendering="crispEdges"
      >
        <rect width={size} height={size} fill="#ffffff" />
        {cells.map(([r, c]) => (
          <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0f172a" />
        ))}
      </svg>
      {amount > 0 && (
        <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
          Rp {Number(amount).toLocaleString('id-ID')}
        </div>
      )}
      <div style={{ fontSize: 10.5, color: '#64748b', wordBreak: 'break-all', textAlign: 'center' }}>
        {payload}
      </div>
    </div>
  );
}
