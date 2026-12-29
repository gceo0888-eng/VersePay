import React, { useEffect, useRef, useState } from 'react';

const DEMO_OTP = '1234';
const WEAK_PINS = new Set([
  '000000', '111111', '222222', '333333', '444444',
  '555555', '666666', '777777', '888888', '999999',
  '123456', '654321', '012345', '112233', '121212',
]);

function normalizeIdPhoneDigits(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.startsWith('62')) return digits.slice(2);
  if (digits.startsWith('0')) return digits.slice(1);
  return digits;
}

function formatIdPhoneDisplay(digits) {
  const clean = digits.slice(0, 13);
  if (clean.length <= 3) return clean;
  if (clean.length <= 7) return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  return `${clean.slice(0, 3)}-${clean.slice(3, 7)}-${clean.slice(7)}`;
}

function checkWeakPin(pin) {
  if (!/^\d{6}$/.test(pin)) return 'PIN harus 6 digit angka.';
  if (WEAK_PINS.has(pin)) return 'PIN terlalu mudah ditebak. Hindari angka berurutan atau sama.';
  if (/^(\d)\1{5}$/.test(pin)) return 'PIN tidak boleh seluruhnya sama.';
  return '';
}

export default function LandingAuthView({
  wallet,
  savedPin = '246810',
  registeredPhones = ['+6281234567890'],
  onCompleteAuth,
}) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [step, setStep] = useState('phone'); // 'phone' | 'otp' | 'pin' | 'confirmPin'
  const [phone, setPhone] = useState(() => normalizeIdPhoneDigits(wallet?.phone || '81234567890'));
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

  const normalizedPhone = `+62${phone}`;
  const isRegistered = registeredPhones.includes(normalizedPhone);

  function handleSendOtp(e) {
    e.preventDefault();
    if (phone.length < 9 || phone.length > 13) {
      setError('Masukkan nomor HP aktif (9–13 digit setelah +62).');
      return;
    }
    if (authMode === 'register' && isRegistered) {
      setError('Nomor sudah terdaftar. Silakan pindah ke tab Login.');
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

  function handleDigitPaste(setter, refs, text, onComplete) {
    const digits = String(text || '').replace(/\D/g, '').slice(0, refs.current.length);
    if (!digits) return;
    setter((prev) => {
      const next = prev.map((_, i) => digits[i] || '');
      if (next.every((d) => d !== '')) {
        setTimeout(() => onComplete?.(next.join('')), 120);
      } else {
        const firstEmpty = next.findIndex((d) => d === '');
        setTimeout(() => refs.current[Math.max(0, firstEmpty)]?.focus(), 10);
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
    const weakMsg = checkWeakPin(code);
    if (authMode === 'register') {
      if (weakMsg) {
        setError(weakMsg);
        setPinDigits(['', '', '', '', '', '']);
        setTimeout(() => pinRefs.current[0]?.focus(), 80);
        return;
      }
      setError('');
      setConfirmDigits(['', '', '', '', '', '']);
      setStep('confirmPin');
      setTimeout(() => confirmRefs.current[0]?.focus(), 140);
      return;
    }

    if (!/^\d{6}$/.test(code)) {
      setError('PIN harus 6 digit angka.');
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
      phone: normalizedPhone,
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
      phone: normalizedPhone,
      pin: code,
    });
  }

  const isRegister = authMode === 'register';
  const greetingTitle = isRegister ? 'Selamat Datang' : 'Selamat Datang Kembali';
  const greetingSubtitle = isRegister
    ? 'Buat akun baru dan amankan dompet digitalmu.'
    : 'Masuk untuk melanjutkan transaksi & cek saldo.';

  const phoneReady = phone.length >= 9;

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
                value={formatIdPhoneDisplay(phone)}
                onChange={(e) => {
                  setPhone(normalizeIdPhoneDigits(e.target.value));
                  if (error) setError('');
                }}
                onPaste={(e) => {
                  e.preventDefault();
                  const pasted = e.clipboardData?.getData('text') || '';
                  setPhone(normalizeIdPhoneDigits(pasted));
                  if (error) setError('');
                }}
                placeholder="811-1234-5678"
                autoFocus
              />
            </div>

            <div className="lg-dana-helper-row">
              <span>
                {phoneReady
                  ? isRegistered
                    ? 'Nomor terdaftar • Alur Login'
                    : 'Nomor baru • Alur Daftar'
                  : 'Nomor hilang atau tidak aktif?'}
              </span>
              <button
                type="button"
                className="lg-dana-helper-btn"
                onClick={() => {
                  setPhone('81234567890');
                  setError('');
                  setInfo('Nomor demo +6281234567890 terpasang.');
                }}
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
              Kode OTP telah dikirim ke <strong>{normalizedPhone}</strong> (Demo: <strong>{DEMO_OTP}</strong>)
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
                  onPaste={(e) => {
                    e.preventDefault();
                    if (error) setError('');
                    handleDigitPaste(setOtpDigits, otpRefs, e.clipboardData?.getData('text'), verifyOtpValue);
                  }}
                  onKeyDown={(e) => handleDigitKeyDown(otpDigits, setOtpDigits, otpRefs, idx, e)}
                />
              ))}
            </div>

            {error && <div className="lg-dana-error">{error}</div>}

            <div className="lg-dana-otp-actions">
              <button type="button" className="lg-dana-link" onClick={() => setStep('phone')}>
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
                ? 'Gunakan 6 digit unik (hindari 123456 atau angka sama).'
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
                  onPaste={(e) => {
                    e.preventDefault();
                    if (error) setError('');
                    handleDigitPaste(setPinDigits, pinRefs, e.clipboardData?.getData('text'), handlePinValue);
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
                  onPaste={(e) => {
                    e.preventDefault();
                    if (error) setError('');
                    handleDigitPaste(setConfirmDigits, confirmRefs, e.clipboardData?.getData('text'), handleConfirmValue);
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
