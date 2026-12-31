import React, { useMemo, useState } from 'react';
import { formatIDR } from '../utils/versePayFormat';

const PRESET_AMOUNTS = [10000, 25000, 50000, 100000, 250000, 500000];
const NUMPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];

function normalizePhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `+62${digits.slice(1)}`;
  if (digits.startsWith('62')) return `+${digits}`;
  return `+${digits}`;
}

export default function TransferView({
  wallet,
  transactions = [],
  onBack,
  onRequestSecurity,
  onNotice,
}) {
  const [recipient, setRecipient] = useState('');
  const [digits, setDigits] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const balance = Number(wallet?.balance || 0);
  const amount = Number(digits || 0);

  const recentRecipients = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const tx of transactions) {
      const target = tx?.recipient || tx?.counterparty;
      if (!target || target === 'QRIS Top-Up' || seen.has(target)) continue;
      seen.add(target);
      list.push(target);
      if (list.length >= 4) break;
    }
    return list.length > 0 ? list : ['+6281234567891', '+6285711223344'];
  }, [transactions]);

  function handleKeypad(key) {
    setError('');
    if (key === 'C') return setDigits('');
    if (key === '⌫') return setDigits((prev) => prev.slice(0, -1));
    setDigits((prev) => (prev.length >= 9 ? prev : `${prev}${key}`));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const cleanRecipient = normalizePhone(recipient) || recipient.trim();
    if (!cleanRecipient || cleanRecipient.replace(/\D/g, '').length < 8) {
      return setError('Masukkan nomor HP atau ID penerima VersePay yang valid.');
    }
    if (amount < 1000) {
      return setError('Nominal transfer minimal Rp 1.000.');
    }
    if (amount > balance) {
      return setError('Saldo VersePay tidak mencukupi.');
    }

    setError('');
    onRequestSecurity?.({
      recipient: cleanRecipient,
      amount,
      baseAmount: amount,
      adminFee: 0,
      note: note.trim() || 'Transfer Sesama VersePay',
      source: 'transfer',
    });
  }

  return (
    <div className="lg-view-enter vp-transfer-page">
      <div className="vp-ref-topbar">
        <button type="button" className="vp-ref-back-btn" aria-label="Kembali" onClick={onBack}>
          ←
        </button>
        <div className="vp-ref-topbar-title">Kirim Saldo</div>
        <button
          type="button"
          className="lg-back-pill"
          style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}
          onClick={() => {
            setRecipient('');
            setDigits('');
            setNote('');
            setError('');
            onNotice?.('Form transfer direset');
          }}
        >
          Reset
        </button>
      </div>

      <form onSubmit={handleSubmit} className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="vp-field-group">
          <span>Tujuan Transfer (Sesama VersePay)</span>
          <input
            type="text"
            className="lg-input"
            placeholder="0812xxxx atau ID VP-xxxx"
            value={recipient}
            onChange={(e) => {
              setRecipient(e.target.value);
              setError('');
            }}
          />
        </div>

        <div className="lg-chip-row">
          {recentRecipients.map((target) => (
            <button
              key={target}
              type="button"
              className={`lg-chip ${recipient === target ? 'is-active' : ''}`}
              onClick={() => {
                setRecipient(target);
                setError('');
              }}
            >
              {target}
            </button>
          ))}
        </div>

        <div className="vp-transfer-amount-box">
          <div className="vp-modal-sub">Nominal Kirim • Saldo {formatIDR(balance)}</div>
          <div className="vp-keypad-amount">{formatIDR(amount)}</div>
          <div className="lg-preset-grid">
            {PRESET_AMOUNTS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`lg-preset-btn ${amount === preset ? 'is-active' : ''}`}
                onClick={() => {
                  setDigits(String(preset));
                  setError('');
                }}
              >
                {formatIDR(preset)}
              </button>
            ))}
          </div>
        </div>

        <div className="vp-numpad-grid">
          {NUMPAD_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className="vp-numpad-key"
              onClick={() => handleKeypad(key)}
            >
              {key}
            </button>
          ))}
        </div>

        <input
          type="text"
          className="lg-input"
          placeholder="Catatan transfer (opsional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        {error && <div className="lg-dana-error">{error}</div>}

        <button type="submit" className="lg-btn-primary" style={{ height: 48 }}>
          Lanjutkan Transfer
        </button>
      </form>
    </div>
  );
}
