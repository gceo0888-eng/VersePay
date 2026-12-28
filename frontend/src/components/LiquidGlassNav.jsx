import React, { useMemo } from 'react';

export type VersePayTab = 'home' | 'history' | 'qris' | 'payments' | 'profile';

interface LiquidGlassNavProps {
  activeTab?: VersePayTab;
  onChange?: (tab: VersePayTab) => void;
}

const TABS: Array<{ id: VersePayTab; label: string; icon: string }> = [
  { id: 'home', label: 'Home', icon: '⌂' },
  { id: 'history', label: 'History', icon: '◷' },
  { id: 'qris', label: 'QRIS', icon: '⊞' },
  { id: 'payments', label: 'Payments', icon: '⇄' },
  { id: 'profile', label: 'Profile', icon: '◉' },
];

export default function LiquidGlassNav({ activeTab = 'home', onChange }: LiquidGlassNavProps) {
  const activeIndex = useMemo(() => {
    const idx = TABS.findIndex((t) => t.id === activeTab);
    return idx >= 0 ? idx : 0;
  }, [activeTab]);

  return (
    <div className="lg-nav-wrap">
      <nav
        className="lg-pill-bar"
        style={{ '--lg-idx': activeIndex } as React.CSSProperties}
        aria-label="Navigasi VersePay"
      >
        <span className="lg-pill-thumb" aria-hidden="true" />
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className="lg-pill-btn"
            aria-current={tab.id === activeTab ? 'page' : undefined}
            onClick={() => onChange?.(tab.id)}
          >
            <span style={{ fontSize: 16, lineHeight: 1 }}>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
