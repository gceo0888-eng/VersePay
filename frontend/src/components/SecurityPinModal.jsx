import React, { useEffect, useRef, useState } from 'react';

const DEMO_PIN = '123456';
const KEY_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['bio', '0', 'del'],
];

function triggerHaptic(ms = 15) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Abaikan jika perangkat tidak mendukung getar
  }
}

function formatIDR(amount = 0) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function SecurityPinModal({
  open,
  pendingTx,
  onClose,
  onVerified,
}) {
  const [pin, setPin] = useState('');
  const [bouncingIndex, setBouncingIndex] = useState(-1);
  const [status, setStatus] = useState('idle'); // 'idle' | 'error' | 'scanning' | 'success'
  const [message, setMessage] = useState('');

  const timersRef = useRef([]);

  function clearTimers() {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }

  function schedule(fn, delay) {
    const id = setTimeout(fn, delay);
    timersRef.current.push(id);
    return id;
  }

  useEffect(() => {
    clearTimers();
    setPin('');
    setBouncingIndex(-1);
    setStatus('idle');
    setMessage('');
    return () => clearTimers();
  }, [open, pendingTx]);

  if (!open || !pendingTx) return null;

  function completeVerification(method) {
    setStatus('success');
    setMessage(method === 'biometric' ? 'Biometrik terverifikasi' : 'PIN benar');
    triggerHaptic(25);
    schedule(() => {
      onVerified?.(pendingTx, method);
    }, 260);
  }

  function handleDigit(digit) {
    if (status === 'scanning' || status === 'success' || status === 'error') return;
    if (pin.length >= 6) return;

    triggerHaptic(15);
    const nextPin = `${pin}${digit}`;
    const idx = nextPin.length - 1;
    setPin(nextPin);
    setBouncingIndex(idx);
    setMessage('');

    schedule(() => {
      setBouncingIndex((curr) => (curr === idx ? -1 : curr));
    }, 240);

    if (nextPin.length === 6) {
      if (nextPin === DEMO_PIN) {
        schedule(() => completeVerification('pin'), 140);
      } else {
        triggerHaptic([30, 40, 30]);
        setStatus('error');
        setMessage('PIN salah. Coba lagi.');
        schedule(() => {
          setPin('');
          setStatus('idle');
          setMessage('');
        }, 620);
      }
    }
  }

  function handleBackspace() {
    if (status === 'scanning' || status === 'success') return;
    triggerHaptic(12);
    setPin((prev) => prev.slice(0, -1));
    setStatus('idle');
    setMessage('');
  }

  function handleBiometric() {
    if (status === 'scanning' || status === 'success') return;
    triggerHaptic(18);
    setStatus('scanning');
    setMessage('Memindai Face ID / Sidik Jari...');
    schedule(() => {
      completeVerification('biometric');
    }, 1050);
  }

  return (
    <div
      className="lg-sheet-backdrop"
      style={{ zIndex: 90 }}
      onClick={() => {
        if (status !== 'scanning' && status !== 'success') onClose?.();
      }}
    >
      <div
        className="lg-sheet lg-security-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Verifikasi Keamanan VersePay"
      >
        <div className="lg-sheet-handle" />

        <div className="lg-security-head">
          <div>
            <div className="lg-security-title">Verifikasi Keamanan</div>
            <div className="lg-security-sub">
              {pendingTx.note || 'Transaksi Keluar'} • <strong>{pendingTx.recipient}</strong>
            </div>
          </div>
          <button
            type="button"
            className="lg-link-btn"
            disabled={status === 'scanning' || status === 'success'}
            onClick={onClose}
          >
            Batal
          </button>
        </div>

        <div className="lg-security-amount">{formatIDR(pendingTx.amount)}</div>

        {status === 'scanning' ? (
          <div className="lg-bio-scanner" aria-live="polite">
            <div className="lg-bio-ring">
              <div className="lg-bio-laser" />
              <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 11c0-1.66 1.34-3 3-3" />
                <path d="M12 3a9 9 0 0 0-9 9v1" />
                <path d="M16.5 4.2A9 9 0 0 1 21 12v1" />
                <path d="M7.5 12a4.5 4.5 0 0 1 8.8-1.3" />
                <path d="M12 15v6" />
                <path d="M8 17.5c0 2 1.2 3.5 2.5 3.5" />
                <path d="M16 17.5c0 2-1.2 3.5-2.5 3.5" />
              </svg>
            </div>
            <div className="lg-bio-label">Memindai Face ID / Sidik Jari...</div>
          </div>
        ) : (
          <div
            className={`lg-pin-dots ${status === 'error' ? 'is-error' : ''} ${status === 'success' ? 'is-success' : ''}`}
            aria-label={`PIN terisi ${pin.length} dari 6 digit`}
          >
            {Array.from({ length: 6 }).map((_, idx) => {
              const filled = idx < pin.length;
              const bouncing = bouncingIndex === idx;
              return (
                <span
                  key={idx}
                  className={`lg-pin-dot ${filled ? 'is-filled' : ''} ${bouncing ? 'is-bounce' : ''}`}
                />
              );
            })}
          </div>
        )}

        <div
          className={`lg-pin-feedback ${status === 'error' ? 'is-error' : ''} ${status === 'success' ? 'is-success' : ''}`}
          aria-live="polite"
        >
          {message || 'Masukkan PIN 6-digit atau gunakan biometrik'}
        </div>

        <div className="lg-keypad">
          {KEY_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="lg-keypad-row">
              {row.map((key) => {
                if (key === 'bio') {
                  return (
                    <button
                      key={key}
                      type="button"
                      className="lg-key-btn lg-key-bio"
                      onClick={handleBiometric}
                      disabled={status === 'scanning' || status === 'success'}
                      aria-label="Verifikasi Biometrik Face ID atau Sidik Jari"
                      title="Face ID / Sidik Jari"
                    >
                      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 3H6a3 3 0 0 0-3 3v3" />
                        <path d="M15 3h3a3 3 0 0 1 3 3v3" />
                        <path d="M9 21H6a3 3 0 0 1-3-3v-3" />
                        <path d="M15 21h3a3 3 0 0 0 3-3v-3" />
                        <path d="M12 8a4 4 0 0 0-4 4v1.5" />
                        <path d="M16 12a4 4 0 0 0-4-4" />
                        <path d="M12 12v4.5" />
                        <path d="M8.5 16.5c.8 1.2 2 1.8 3.5 1.8" />
                      </svg>
                    </button>
                  );
                }

                if (key === 'del') {
                  return (
                    <button
                      key={key}
                      type="button"
                      className="lg-key-btn lg-key-action"
                      onClick={handleBackspace}
                      disabled={status === 'scanning' || status === 'success'}
                      aria-label="Hapus digit PIN"
                    >
                      ⌫
                    </button>
                  );
                }

                return (
                  <button
                    key={key}
                    type="button"
                    className="lg-key-btn"
                    onClick={() => handleDigit(key)}
                    disabled={status === 'scanning' || status === 'success'}
                  >
                    {key}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="lg-pin-hint">PIN Demo: 123456</div>
      </div>
    </div>
  );
}
