import React, { useEffect, useRef, useState } from 'react';

const DEMO_OTP = '1234';

export default function LandingAuthView({ wallet, savedPin = '123456', onCompleteAuth }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [step, setStep] = useState('phone'); // 'phone' | 'otp' | 'pin' | 'confirmPin'
  const [phone, setPhone] = useState(() => {
    const raw = String(wallet?.phone || '').replace(/\D/g, '');
    if (raw.startsWith('62')) return raw.slice(2);
    if (raw.startsWith('0')) return raw.slice(1);
    return raw;
  });
  const [otpDigits, setOtpDigits] = useState(['', '', '', '']);
  const [pinDigits, setPinDigits] = useState(['', '', '', '', '', '']);
  const [confirmDigits, setConfirmDigits] = useState(['', '', '', '', '', '']);
  const [revealPin, setRevealPin] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const otpRefs = useRef([]);
  const pinRefs = useRef([]);
  const confirmRefs = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function switchMode(nextMode) {
    setAuthMode(nextMode);
    setStep('phone');
    setOtpDigits(['', '', '', '']);
    setPinDigits(['', '', '', '', '', '']);
    setConfirmDigits(['', '', '', '', '', '']);
    setRevealPin(false);
    setError('');
    setInfo('');
  }

  function handleSendOtp(e) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 9 || digits.length > 13) {
      setError('Masukkan nomor HP aktif (9–13 digit setelah +62).');
      return;
    }
    setError('');
    setInfo('');
    setCooldown(32);
    setStep('otp');
    setTimeout(() => otpRefs.current[0]?.focus(), 140);
  }

  function updateDigitArray(setter, refs, idx, value, onComplete) {
    const clean = value.replace(/\D/g, '').slice(-1);
    setter((prev) => {
      const next = [...prev];
      next[idx] = clean;
      if (clean && idx < refs.current.length - 1) {
        setTimeout(() => refs.current[idx + 1]?.focus(), 10);
      }
      if (next.every((d) => d !== '')) {
        setTimeout(() => onComplete?.(next.join('')), 120);
      }
      return next;
    });
  }

  function handleDigitKeyDown(arr, setter, refs, idx, e) {
    if (e.key === 'Backspace' && !arr[idx] && idx > 0) {
      setter((prev) => {
        const next = [...prev];
        next[idx - 1] = '';
        return next;
      });
      refs.current[idx - 1]?.focus();
    }
  }

  function verifyOtpValue(code) {
    if (code !== DEMO_OTP) {
      setError(`Kode OTP salah. Gunakan ${DEMO_OTP} untuk demo.`);
      setOtpDigits(['', '', '', '']);
      setTimeout(() => otpRefs.current[0]?.focus(), 80);
      return;
    }
    setError('');
    setPinDigits(['', '', '', '', '', '']);
    setStep('pin');
    setTimeout(() => pinRefs.current[0]?.focus(), 140);
  }

  function handlePinValue(code) {
    if (!/^\d{6}$/.test(code)) {
      setError('PIN harus 6 digit angka.');
      return;
    }

    if (authMode === 'register') {
      setError('');
      setConfirmDigits(['', '', '', '', '', '']);
      setStep('confirmPin');
      setTimeout(() => confirmRefs.current[0]?.focus(), 140);
      return;
    }

    if (code !== savedPin) {
      setError(`PIN tidak cocok. PIN demo: ${savedPin}.`);
      setPinDigits(['', '', '', '', '', '']);
      setTimeout(() => pinRefs.current[0]?.focus(), 80);
      return;
    }

    setError('');
    onCompleteAuth?.({
      mode: 'login',
      phone: `+62${phone.replace(/\D/g, '')}`,
      pin: code,
    });
  }

  function handleConfirmValue(code) {
    const firstPin = pinDigits.join('');
    if (code !== firstPin) {
      setError('Konfirmasi PIN tidak sama. Ulangi lagi.');
      setConfirmDigits(['', '', '', '', '', '']);
      setTimeout(() => confirmRefs.current[0]?.focus(), 80);
      return;
    }
    setError('');
    onCompleteAuth?.({
      mode: 'register',
      phone: `+62${phone.replace(/\D/g, '')}`,
      pin: code,
    });
  }

  const isRegister = authMode === 'register';
  const greetingTitle = isRegister ? 'Selamat Datang' : 'Selamat Datang Kembali';
  const greetingSubtitle = isRegister
    ? 'Buat akun baru dan amankan dompet digitalmu.'
    : 'Masuk untuk melanjutkan transaksi & cek saldo.';

  const phoneReady = phone.replace(/\D/g, '').length >= 9;

  return (
    <div className="lg-dana-auth lg-view-enter">
      <div className="lg-dana-topbar">
        <button
          type="button"
          className="lg-dana-back"
          onClick={() => {
            if (step === 'confirmPin') setStep('pin');
            else if (step === 'pin') setStep('otp');
            else if (step === 'otp') setStep('phone');
            else switchMode(isRegister ? 'login' : 'register');
          }}
          aria-label="Kembali"
        >
          ‹
        </button>

        <div className="lg-dana-brand">
          <span className="lg-dana-brand-dot">VP</span>
          <span className="lg-dana-brand-text">VersePay</span>
        </div>

        <div style={{ width: 34 }} />
      </div>

      <div className="lg-dana-greeting">
        <h1 className="lg-dana-title">{greetingTitle}</h1>
        <p className="lg-dana-sub">{greetingSubtitle}</p>
      </div>

      <div className="lg-dana-mode-switch" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={!isRegister}
          className={`lg-dana-mode-btn ${!isRegister ? 'is-active' : ''}`}
          onClick={() => switchMode('login')}
        >
          Login
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isRegister}
          className={`lg-dana-mode-btn ${isRegister ? 'is-active' : ''}`}
          onClick={() => switchMode('register')}
        >
          Daftar
        </button>
      </div>

      <div key={`${authMode}-${step}`} className="lg-auth-step-enter">
        {step === 'phone' && (
          <form onSubmit={handleSendOtp} className="lg-dana-card">
            <div className="lg-dana-field-labels">
              <span>Negara</span>
              <span>Nomor HP</span>
            </div>

            <div className="lg-dana-phone-row">
              <div className="lg-dana-country">
                <span className="lg-flag-id" aria-hidden="true" />
                <span>+62</span>
              </div>
              <input
                className="lg-dana-phone-input"
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, ''));
                  if (error) setError('');
                }}
                placeholder="811-1234-5678"
                autoFocus
              />
            </div>

            <div className="lg-dana-helper-row">
              <span>Nomor hilang atau tidak aktif?</span>
              <button
                type="button"
                className="lg-dana-helper-btn"
                onClick={() => setInfo('Gunakan nomor aktif atau lanjutkan dengan nomor demo +6281234567890.')}
              >
                Ganti nomor ›
              </button>
            </div>

            {info && <div className="lg-dana-info">{info}</div>}
            {error && <div className="lg-dana-error">{error}</div>}

            <p className="lg-dana-terms">
              Kami akan menggunakan nomor ini sebagai ID akunmu. Dengan melanjutkan, kamu menyetujui S&amp;K serta Kebijakan Privasi VersePay.
            </p>

            <button
              type="submit"
              className={`lg-dana-submit ${phoneReady ? 'is-ready' : ''}`}
            >
              LANJUTKAN
            </button>
          </form>
        )}

        {step === 'otp' && (
          <div className="lg-dana-card" style={{ textAlign: 'center' }}>
            <div className="lg-dana-card-title">Masukkan OTP</div>
            <div className="lg-dana-card-sub">
              Kode OTP telah dikirim ke <strong>+62{phone}</strong> (Demo: <strong>{DEMO_OTP}</strong>)
            </div>

            <div className="lg-otp-boxes">
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => { otpRefs.current[idx] = el; }}
                  className="lg-otp-box"
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => {
                    if (error) setError('');
                    updateDigitArray(setOtpDigits, otpRefs, idx, e.target.value, verifyOtpValue);
                  }}
                  onKeyDown={(e) => handleDigitKeyDown(otpDigits, setOtpDigits, otpRefs, idx, e)}
                />
              ))}
            </div>

            {error && <div className="lg-dana-error">{error}</div>}

            <div className="lg-dana-otp-actions">
              <button
                type="button"
                className="lg-dana-link"
                onClick={() => setStep('phone')}
              >
                NOMOR HILANG?
              </button>
              <button
                type="button"
                className="lg-dana-link"
                disabled={cooldown > 0}
                onClick={() => {
                  setCooldown(32);
                  setInfo(`OTP baru dikirim (Demo: ${DEMO_OTP})`);
                }}
              >
                {cooldown > 0 ? `KIRIM ULANG (${cooldown}S)` : 'KIRIM ULANG'}
              </button>
            </div>
          </div>
        )}

        {step === 'pin' && (
          <div className="lg-dana-card" style={{ textAlign: 'center' }}>
            <div className="lg-dana-card-title">
              {isRegister ? 'Buat PIN VersePay' : 'Masukkan PIN VersePay'}
            </div>
            <div className="lg-dana-card-sub">
              {isRegister
                ? 'Gunakan 6 digit angka yang mudah diingat.'
                : `PIN demo saat ini: ${savedPin}`}
            </div>

            <div className="lg-pin-boxes">
              {pinDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => { pinRefs.current[idx] = el; }}
                  className="lg-pin-box"
                  type={revealPin ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => {
                    if (error) setError('');
                    updateDigitArray(setPinDigits, pinRefs, idx, e.target.value, handlePinValue);
                  }}
                  onKeyDown={(e) => handleDigitKeyDown(pinDigits, setPinDigits, pinRefs, idx, e)}
                />
              ))}
            </div>

            {error && <div className="lg-dana-error">{error}</div>}

            <div className="lg-dana-pin-tools">
              <button
                type="button"
                className="lg-dana-pill-btn"
                onClick={() => setRevealPin((v) => !v)}
              >
                {revealPin ? 'SEMBUNYIKAN' : 'TAMPILKAN'}
              </button>
              {!isRegister && (
                <button
                  type="button"
                  className="lg-dana-link"
                  onClick={() => {
                    setError('');
                    setInfo(`Gunakan PIN demo: ${savedPin}`);
                  }}
                >
                  LUPA PIN?
                </button>
              )}
            </div>
          </div>
        )}

        {step === 'confirmPin' && (
          <div className="lg-dana-card" style={{ textAlign: 'center' }}>
            <div className="lg-dana-card-title">Konfirmasi PIN VersePay</div>
            <div className="lg-dana-card-sub">
              Ketik ulang 6 digit PIN untuk menyelesaikan pendaftaran.
            </div>

            <div className="lg-pin-boxes">
              {confirmDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => { confirmRefs.current[idx] = el; }}
                  className="lg-pin-box"
                  type={revealPin ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => {
                    if (error) setError('');
                    updateDigitArray(setConfirmDigits, confirmRefs, idx, e.target.value, handleConfirmValue);
                  }}
                  onKeyDown={(e) => handleDigitKeyDown(confirmDigits, setConfirmDigits, confirmRefs, idx, e)}
                />
              ))}
            </div>

            {error && <div className="lg-dana-error">{error}</div>}

            <div className="lg-dana-pin-tools">
              <button
                type="button"
                className="lg-dana-pill-btn"
                onClick={() => setRevealPin((v) => !v)}
              >
                {revealPin ? 'SEMBUNYIKAN' : 'TAMPILKAN'}
              </button>
              <button
                type="button"
                className="lg-dana-link"
                onClick={() => {
                  setConfirmDigits(['', '', '', '', '', '']);
                  setStep('pin');
                }}
              >
                UBAH PIN
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
