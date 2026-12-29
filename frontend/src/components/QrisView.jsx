import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';

function buildQrMatrix(payload) {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const cells = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inFinder =
        (r < 7 && c < 7) ||
        (r < 7 && c >= size - 7) ||
        (r >= size - 7 && c < 7);
      let dark = false;
      if (inFinder) {
        const lr = r >= size - 7 ? r - (size - 7) : r;
        const lc = c >= size - 7 ? c - (size - 7) : c;
        dark =
          lr === 0 ||
          lr === 6 ||
          lc === 0 ||
          lc === 6 ||
          (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
      } else {
        const mix = (hash ^ (r * 37 + c * 17) ^ ((r * c) % 13)) >>> 0;
        dark = mix % 3 === 0;
      }
      cells.push(dark);
    }
  }
  return { size, cells };
}

function triggerLightVibration() {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(60);
    } catch {
      // Abaikan jika tidak didukung
    }
  }
}

function parseScannedQr(rawLabel) {
  const parts = String(rawLabel || '').split('|');
  const lastNumber = Number(parts[parts.length - 1]);
  const hasAmount = parts.length >= 4 && Number.isFinite(lastNumber) && lastNumber > 0;
  const merchant = parts[2] || parts[0] || 'Merchant QRIS';
  return {
    merchant,
    amount: hasAmount ? lastNumber : 0,
    isDynamic: hasAmount,
  };
}

export default function QrisView({ wallet, onGenerateQr, onScanPay }) {
  const [mode, setMode] = useState('scan'); // 'scan' | 'myqr'
  const [qrAmountDigits, setQrAmountDigits] = useState(
    wallet?.qrAmount ? String(wallet.qrAmount) : ''
  );
  const [uploadedPreview, setUploadedPreview] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [detectedMerchant, setDetectedMerchant] = useState(null);
  const [staticAmountDigits, setStaticAmountDigits] = useState('');
  const [staticError, setStaticError] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const autoScanTimerRef = useRef(null);
  const hasAutoScannedRef = useRef(false);

  const walletId = wallet?.walletId || 'VP-8820-9012';
  const myQrPayload = wallet?.qrPayload || `VERSEPAY|${walletId}|STATIC`;
  const qrMatrix = useMemo(() => buildQrMatrix(myQrPayload), [myQrPayload]);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  function handleQrDetected(rawPayload) {
    if (scanning) return;
    setScanning(true);
    triggerLightVibration();

    const parsed = parseScannedQr(rawPayload);
    setTimeout(() => {
      setScanning(false);
      if (parsed.isDynamic) {
        onScanPay?.(parsed.merchant, parsed.amount);
      } else {
        setStaticAmountDigits('');
        setStaticError('');
        setDetectedMerchant(parsed.merchant);
      }
    }, 350);
  }

  useEffect(() => {
    let cancelled = false;
    hasAutoScannedRef.current = false;

    async function startCamera() {
      if (mode !== 'scan' || uploadedPreview || detectedMerchant) {
        stopCamera();
        return;
      }
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraActive(true);

        if ('BarcodeDetector' in window && !hasAutoScannedRef.current) {
          const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
          const interval = setInterval(async () => {
            if (cancelled || hasAutoScannedRef.current || !videoRef.current) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes && codes.length > 0 && codes[0].rawValue) {
                hasAutoScannedRef.current = true;
                clearInterval(interval);
                stopCamera();
                handleQrDetected(codes[0].rawValue);
              }
            } catch {
              // Lanjut memindai frame berikutnya
            }
          }, 450);

          autoScanTimerRef.current = interval;
        }
      } catch {
        if (!cancelled) {
          setCameraActive(false);
        }
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      if (autoScanTimerRef.current) clearInterval(autoScanTimerRef.current);
      stopCamera();
    };
  }, [mode, uploadedPreview, detectedMerchant]);

  useEffect(() => {
    return () => {
      if (uploadedPreview && uploadedPreview.startsWith('blob:')) {
        URL.revokeObjectURL(uploadedPreview);
      }
    };
  }, [uploadedPreview]);

  function handleGalleryUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (uploadedPreview && uploadedPreview.startsWith('blob:')) {
      URL.revokeObjectURL(uploadedPreview);
    }

    const objectUrl = URL.createObjectURL(file);
    const cleanName = file.name
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .toUpperCase();

    const amountMatch = cleanName.match(/(\d{4,9})$/);
    const payload = amountMatch
      ? `VERSEPAY|GALLERY|${cleanName}|${amountMatch[1]}`
      : `VERSEPAY|GALLERY|${cleanName || 'QR-STATIC'}`;

    stopCamera();
    setUploadedPreview(objectUrl);
    handleQrDetected(payload);
  }

  function handleSubmitStaticAmount(e) {
    e.preventDefault();
    const numeric = Number(String(staticAmountDigits || '').replace(/\D/g, '') || 0);
    if (numeric <= 0) {
      setStaticError('Masukkan nominal pembayaran terlebih dahulu.');
      return;
    }
    const merchant = detectedMerchant || 'Merchant QRIS';
    setDetectedMerchant(null);
    setStaticAmountDigits('');
    setStaticError('');
    onScanPay?.(merchant, numeric);
  }

  function handleApplyDynamicQr(e) {
    e.preventDefault();
    const numeric = Number(String(qrAmountDigits || '').replace(/\D/g, '') || 0);
    onGenerateQr?.(numeric);
  }

  return (
    <div className="lg-view-enter">
      <div>
        <h1 className="lg-large-title">QRIS</h1>
        <p className="lg-subtitle">Scan pembayaran atau tampilkan QRIS VersePay</p>
      </div>

      <div className="lg-chip-row">
        <button
          type="button"
          className={`lg-chip ${mode === 'scan' ? 'is-active' : ''}`}
          onClick={() => {
            setUploadedPreview('');
            setDetectedMerchant(null);
            setMode('scan');
          }}
        >
          Scan QRIS
        </button>
        <button
          type="button"
          className={`lg-chip ${mode === 'myqr' ? 'is-active' : ''}`}
          onClick={() => {
            stopCamera();
            setMode('myqr');
          }}
        >
          QRIS Saya
        </button>
      </div>

      {mode === 'scan' ? (
        <section className="lg-surface vp-scanner-card">
          <div className="vp-scanner-frame" role="region" aria-label="Kamera QRIS">
            {uploadedPreview ? (
              <img
                src={uploadedPreview}
                alt="QR dari galeri"
                className="vp-scanner-preview-img"
              />
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="vp-scanner-video"
                  style={{ display: cameraActive ? 'block' : 'none' }}
                />
                {!cameraActive && <div className="vp-scanner-grid-bg" />}
              </>
            )}

            <span className="vp-corner vp-corner--tl" />
            <span className="vp-corner vp-corner--tr" />
            <span className="vp-corner vp-corner--bl" />
            <span className="vp-corner vp-corner--br" />

            <div className={`vp-laser-line ${scanning ? 'is-fast' : ''}`} />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleGalleryUpload}
          />

          <button
            type="button"
            className="lg-btn-primary"
            style={{ width: '100%' }}
            onClick={() => fileInputRef.current?.click()}
          >
            Upload QR dari Galeri
          </button>
        </section>
      ) : (
        <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
          <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>Kode QRIS Aktif</div>
              <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>{walletId}</div>
            </div>
            <span className="lg-receipt-badge">
              {wallet?.qrAmount > 0 ? 'DINAMIS' : 'STATIS'}
            </span>
          </div>

          <div className="lg-qr-frame">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${qrMatrix.size}, 9px)`,
                gap: 0,
                width: qrMatrix.size * 9,
                height: qrMatrix.size * 9,
              }}
            >
              {qrMatrix.cells.map((dark, idx) => (
                <div
                  key={idx}
                  style={{
                    width: 9,
                    height: 9,
                    background: dark ? '#0b1324' : '#ffffff',
                  }}
                />
              ))}
            </div>
            <div className="lg-qr-center-badge">VP</div>
          </div>

          <form onSubmit={handleApplyDynamicQr} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              type="text"
              inputMode="numeric"
              className="lg-input"
              placeholder="Nominal QRIS dinamis (kosongkan untuk statis)"
              value={qrAmountDigits ? Number(qrAmountDigits).toLocaleString('id-ID') : ''}
              onChange={(e) => setQrAmountDigits(e.target.value.replace(/\D/g, ''))}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="lg-btn-secondary"
                onClick={() => {
                  setQrAmountDigits('');
                  onGenerateQr?.(0);
                }}
              >
                Reset Statis
              </button>
              <button type="submit" className="lg-btn-primary">
                {Number(qrAmountDigits || 0) > 0
                  ? `Set ${formatIDR(Number(qrAmountDigits))}`
                  : 'Perbarui QRIS'}
              </button>
            </div>
          </form>
        </section>
      )}

      {detectedMerchant && typeof document !== 'undefined' &&
        createPortal(
          <div
            className="lg-sheet-backdrop vp-modal-center-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setDetectedMerchant(null);
                setUploadedPreview('');
              }
            }}
          >
            <form
              className="lg-sheet vp-modal-center-sheet"
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmitStaticAmount}
            >
              <div className="lg-sheet-handle" />
              <div className="vp-modal-head">
                <div>
                  <div className="vp-modal-title">Nominal Pembayaran</div>
                  <div className="vp-modal-sub">{detectedMerchant}</div>
                </div>
                <button
                  type="button"
                  className="lg-back-pill"
                  onClick={() => {
                    setDetectedMerchant(null);
                    setUploadedPreview('');
                  }}
                >
                  Batal
                </button>
              </div>

              <input
                type="text"
                inputMode="numeric"
                className="lg-input"
                placeholder="Masukkan nominal (contoh: 20.000)"
                value={staticAmountDigits ? Number(staticAmountDigits).toLocaleString('id-ID') : ''}
                onChange={(e) => {
                  setStaticError('');
                  setStaticAmountDigits(e.target.value.replace(/\D/g, ''));
                }}
                autoFocus
              />

              {staticError && <div className="lg-dana-error">{staticError}</div>}

              <button type="submit" className="lg-btn-primary">
                Lanjut Konfirmasi
              </button>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
}
