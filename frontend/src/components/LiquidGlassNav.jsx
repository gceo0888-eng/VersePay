import React from 'react';

const LEFT_TABS = [
  { id: 'home', label: 'Home' },
  { id: 'history', label: 'History' },
];

const RIGHT_TABS = [
  { id: 'payments', label: 'Payments' },
  { id: 'profile', label: 'Profile' },
];

function NavIcon({ id }) {
  if (id === 'home') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" />
      </svg>
    );
  }
  if (id === 'history') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    );
  }
  if (id === 'qris') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" />
        <rect x="7" y="7" width="4" height="4" rx="0.8" />
        <rect x="13" y="7" width="4" height="4" rx="0.8" />
        <rect x="7" y="13" width="4" height="4" rx="0.8" />
        <path d="M14 14h3v3h-3z" />
      </svg>
    );
  }
  if (id === 'payments') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M22 2L11 13" />
        <path d="M22 2L15 22l-4-9-9-4 20-7z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20a8 8 0 0 1 16 0" />
    </svg>
  );
}

export default function LiquidGlassNav({ activeTab = 'home', onChange }) {
  return (
    <nav className="lg-nav-wrap" aria-label="Navigasi utama VersePay">
      <div className="lg-nav-pill">
        {LEFT_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`lg-nav-btn ${active ? 'is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => onChange?.(tab.id)}
            >
              <NavIcon id={tab.id} />
              <span>{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          className={`lg-nav-fab ${activeTab === 'qris' ? 'is-active' : ''}`}
          aria-label="Scan QRIS"
          aria-current={activeTab === 'qris' ? 'page' : undefined}
          onClick={() => onChange?.('qris')}
        >
          <NavIcon id="qris" />
          <span>QRIS</span>
        </button>

        {RIGHT_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`lg-nav-btn ${active ? 'is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => onChange?.(tab.id)}
            >
              <NavIcon id={tab.id} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
