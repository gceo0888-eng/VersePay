import React from 'react';
import useRollingBalance from '../hooks/useRollingBalance';

function formatIDR(amount = 0) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function RollingBalanceCounter({
  value,
  visible = true,
  hiddenText = 'Rp •••••••',
  className = '',
}) {
  const { displayValue, deltaDirection } = useRollingBalance(value);

  const glowClass =
    visible && deltaDirection === 'up'
      ? 'is-glow-up'
      : visible && deltaDirection === 'down'
        ? 'is-glow-down'
        : '';

  return (
    <span
      className={`lg-rolling-balance ${glowClass} ${className}`.trim()}
      aria-live="polite"
    >
      {visible ? formatIDR(displayValue) : hiddenText}
    </span>
  );
}
