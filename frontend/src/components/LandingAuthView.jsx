import React, { useEffect, useState } from 'react';
import { formatIDR } from '../utils/versePayFormat';

const DEMO_OTP = '1234';

export default function LandingAuthView({ wallet, savedPin = '123456', onCompleteAuth }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [step, setStep] = useState('phone'); // 'phone' | 'otp' | 'pin' | 'confirmPin'
  const [phone, setPhone] = useState(wallet?.phone || '081234567890');
  const [otp, setOtp] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function switchMode(nextMode) {
    setAuthMode(nextMode);
    setStep('phone');
    setOtp('');
    setPin('');
    setConfirmPin('');
    setError('');
  }

  function handleSendOtp(e) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 9) {
      setError('Masukkan nomor HP aktif minimal 9 digit.');
      return;
    }
    setError('');
    setCooldown(30);
    setStep('otp');
  }

  function handleVerifyOtp(e) {
    e.preventDefault();
    if (otp.trim() !== DEMO_OTP) {
      setError(`Kode OTP salah. Gunakan ${DEMO_OTP} untuk demo.`);
      return;
    }
    setError('');
    setStep('pin');
  }

  function handlePinStep(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      setError('PIN harus terdiri dari 6 digit angka.');
      return;
    }

    if (authMode === 'register') {
      setError('');
      setStep('confirmPin');
      return;
    }

    if (pin !== savedPin) {
      setError(`PIN tidak cocok. PIN demo saat ini: ${savedPin}.`);
      return;
    }

    setError('');
    onCompleteAuth?.({
      mode: 'login',
      phone: phone.trim(),
      pin,
    });
  }

  function handleConfirmRegisterPin(e) {
    e.preventDefault();
    if (confirmPin !== pin) {
      setError('Konfirmasi PIN tidak sama dengan PIN sebelumnya.');
      return;
    }
    setError('');
    onCompleteAuth?.({
      mode: 'register',
      phone: phone.trim(),
      pin,
    });
  }

  const stepsOrder =
    authMode === 'register'
      ? ['No HP', 'OTP', 'PIN', 'Konfirmasi']
      : ['No HP', 'OTP', 'PIN'];

  const activeIdx =
    step === 'phone' ? 0 : step === 'otp' ? 1 : step === 'pin' ? 2 : 3;

  return (
    <div className="lg-view-enter" style={{ paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <section className="lg-balance-card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.08em', opacity: 0.9 }}>
            VERSEPAY
          </span>
          <span style={{ fontSize: 12, opacity: 0.9 }}>
            Saldo: {formatIDR(wallet?.balance || 0)}
          </span>
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: '8px 0 4px' }}>
          {authMode === 'login' ? 'Masuk ke VersePay' : 'Daftar Akun VersePay'}
        </h1>
        <p style={{ fontSize: 12.5, opacity: 0.88, margin: 0 }}>
          {authMode === 'login'
            ? 'Verifikasi nomor HP, kode OTP, lalu PIN 6-digit.'
            : 'Buat akun baru: No HP → OTP → PIN → Konfirmasi PIN.'}
        </p>
      </section>

      <div className="lg-auth-tabs">
        <button
          type="button"
          className={`lg-auth-tab ${authMode === 'login' ? 'is-active' : ''}`}
          onClick={() => switchMode('login')}
        >
          Login
        </button>
        <button
          type="button"
          className={`lg-auth-tab ${authMode === 'register' ? 'is-active' : ''}`}
          onClick={() => switchMode('register')}
        >
          Daftar
        </button>
      </div>

      <div className="lg-step-strip">
        {stepsOrder.map((label, idx) => (
          <div key={label} className={`lg-step-pill ${idx <= activeIdx ? 'is-done' : ''}`}>
            {idx + 1}. {label}
          </div>
        ))}
      </div>

      <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {step === 'phone' && (
          <form onSubmit={handleSendOtp} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontWeight: 800, fontSize: 16 }}>Masukkan Nomor HP</div>
            <input
              className="lg-input"
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (error) setError('');
              }}
              placeholder="081234567890"
              required
            />
            {error && <div style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600 }}>{error}</div>}
            <button type="submit" className="lg-btn-primary">
              Kirim Kode OTP
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 16 }}>Verifikasi OTP</div>
              <button type="button" className="lg-link-btn" onClick={() => setStep('phone')}>
                ‹ Ubah No HP
              </button>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--lg-muted)' }}>
              Kode dikirim ke <strong>{phone}</strong> (OTP Demo: <strong>{DEMO_OTP}</strong>)
            </div>
            <input
              className="lg-input"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, ''));
                if (error) setError('');
              }}
              placeholder="Masukkan 4 digit OTP"
              required
            />
            {error && <div style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600 }}>{error}</div>}
            <button type="submit" className="lg-btn-primary">
              Lanjut ke PIN
            </button>
            <button
              type="button"
              className="lg-btn-secondary"
              disabled={cooldown > 0}
              onClick={() => setCooldown(30)}
            >
              {cooldown > 0 ? `Kirim ulang OTP (${cooldown}d)` : 'Kirim Ulang OTP'}
            </button>
          </form>
        )}

        {step === 'pin' && (
          <form onSubmit={handlePinStep} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 16 }}>
                {authMode === 'register' ? 'Buat PIN 6-Digit' : 'Masukkan PIN 6-Digit'}
              </div>
              <button type="button" className="lg-link-btn" onClick={() => setStep('otp')}>
                ‹ OTP
              </button>
            </div>
            <input
              className="lg-input"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, ''));
                if (error) setError('');
              }}
              placeholder="6 digit angka"
              required
            />
            <div style={{ fontSize: 11.5, color: 'var(--lg-muted)' }}>
              PIN Demo: {savedPin}
            </div>
            {error && <div style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600 }}>{error}</div>}
            <button type="submit" className="lg-btn-primary">
              {authMode === 'register' ? 'Lanjut Konfirmasi PIN' : 'Masuk ke Home'}
            </button>
          </form>
        )}

        {step === 'confirmPin' && (
          <form onSubmit={handleConfirmRegisterPin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 16 }}>Konfirmasi PIN 6-Digit</div>
              <button type="button" className="lg-link-btn" onClick={() => setStep('pin')}>
                ‹ Ulangi PIN
              </button>
            </div>
            <input
              className="lg-input"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => {
                setConfirmPin(e.target.value.replace(/\D/g, ''));
                if (error) setError('');
              }}
              placeholder="Ketik ulang 6 digit PIN"
              required
            />
            {error && <div style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600 }}>{error}</div>}
            <button type="submit" className="lg-btn-primary">
              Selesai & Masuk ke Home
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
