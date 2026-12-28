import React, { useEffect, useMemo, useRef, useState } from 'react';
import { formatIDR } from '../utils/versePayFormat';

function buildQrMatrix(seedText = 'VERSEPAY') {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const cells = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 7 && c < 7;
      const inTopRight = r < 7 && c >= size - 7;
      const inBottomLeft = r >= size - 7 && c < 7;

      let dark = false;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lr = inBottomLeft ? r - (size - 7) : r;
        const lc = inTopRight ? c - (size - 7) : c;
        const border = lr === 0 || lr === 6 || lc === 0 || lc === 6;
        const center = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
        dark = border || center;
      } else {
        const mix = (hash ^ (r * 73856093) ^ (c * 19349663)) >>> 0;
        dark = (mix % 5) < 2;
      }

      if (dark) {
        cells.push(<rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" rx="0.18" />);
      }
    }
  }
  return cells;
}

export default function QrisView({ wallet, onGenerateQr, onScanPay }) {
  const [mode, setMode] = useState('display'); // 'display' | 'scan'
  const [dynamicAmount, setDynamicAmount] = useState('');
  const [scanPayload, setScanPayload] = useState('WARUNG-KOPI-VERSEPAY-01');
  const [cameraState, setCameraState] = useState('idle'); // 'idle' | 'active' | 'fallback'
  const [cameraMessage, setCameraMessage] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const payloadText =
    wallet?.qrPayload || `VERSEPAY|${wallet?.walletId || 'VP-8820-9012'}|STATIC`;

  const matrixCells = useMemo(() => buildQrMatrix(payloadText), [payloadText]);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  useEffect(() => {
    if (mode !== 'scan') {
      stopCamera();
      setCameraState('idle');
      return undefined;
    }

    let cancelled = false;

    async function startCamera() {
      if (!navigator?.mediaDevices?.getUserMedia) {
        setCameraState('fallback');
        setCameraMessage('Browser tidak mendukung akses kamera langsung.');
        return;
      }

      setCameraState('idle');
      setCameraMessage('Meminta izin kamera...');

      try {
        let stream = null;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState('active');
        setCameraMessage('');
      } catch (err) {
        if (cancelled) return;
        setCameraState('fallback');
        setCameraMessage(
          err?.name === 'NotAllowedError'
            ? 'Izin kamera ditolak. Gunakan input kode merchant di bawah.'
            : 'Kamera tidak tersedia di perangkat ini. Gunakan input kode merchant.'
        );
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [mode]);

  function handleUpdateQr(e) {
    e.preventDefault();
    onGenerateQr?.(Number(dynamicAmount || 0));
  }

  function handleSimulateScan(e) {
    e.preventDefault();
    const target = scanPayload.trim() || 'MERCHANT-VERSEPAY-DEMO';
    stopCamera();
    onScanPay?.(target);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <h1 className="lg-large-title">QRIS</h1>
        <p className="lg-subtitle">Tunjukkan kode QRIS atau pindai merchant untuk bayar</p>
      </div>

      <div className="lg-qris-inline-wrap">
        <div className="lg-qris-switcher" role="tablist" aria-label="Mode QRIS">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'display'}
            className={`lg-qris-switch-btn ${mode === 'display' ? 'is-active' : ''}`}
            onClick={() => setMode('display')}
          >
            QRIS Saya
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'scan'}
            className={`lg-qris-switch-btn ${mode === 'scan' ? 'is-active' : ''}`}
            onClick={() => setMode('scan')}
          >
            Scan Kamera
          </button>
        </div>
      </div>

      {mode === 'display' ? (
        <section
          key="display"
          className="lg-surface lg-view-enter"
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: 20 }}
        >
          <div className="lg-qr-frame">
            <svg
              viewBox="0 0 21 21"
              width="196"
              height="196"
              fill="#0f172a"
              role="img"
              aria-label="Kode QRIS VersePay"
            >
              {matrixCells}
            </svg>
            <div className="lg-qr-center-badge">VP</div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--lg-blue)' }}>
              QRIS • {wallet?.walletId || 'VP-8820-9012'}
            </div>
            {Number(wallet?.qrAmount || 0) > 0 && (
              <div style={{ fontWeight: 800, fontSize: 18, marginTop: 2 }}>
                {formatIDR(wallet.qrAmount)}
              </div>
            )}
            <div style={{ fontSize: 11.5, color: 'var(--lg-muted)', marginTop: 4, wordBreak: 'break-all' }}>
              {payloadText}
            </div>
          </div>

          <form onSubmit={handleUpdateQr} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              className="lg-input"
              type="number"
              min="0"
              value={dynamicAmount}
              onChange={(e) => setDynamicAmount(e.target.value)}
              placeholder="Nominal dinamis (opsional, mis. 20000)"
            />
            <button type="submit" className="lg-btn-primary">
              Perbarui QRIS
            </button>
          </form>
        </section>
      ) : (
        <section
          key="scan"
          className="lg-surface lg-view-enter"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div className="lg-scan-viewport">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="lg-scan-video"
              style={{ display: cameraState === 'active' ? 'block' : 'none' }}
            />
            <div className="lg-scan-reticle" />
            <div className="lg-bio-laser" />
            {cameraState !== 'active' && (
              <div style={{ position: 'relative', zIndex: 2, textAlign: 'center', color: '#ffffff' }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>Kamera QRIS</div>
                <div style={{ fontSize: 12, opacity: 0.88, marginTop: 4 }}>
                  {cameraMessage || 'Menyiapkan kamera...'}
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSimulateScan} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              className="lg-input"
              value={scanPayload}
              onChange={(e) => setScanPayload(e.target.value)}
              placeholder="Kode merchant QRIS"
            />
            <button type="submit" className="lg-btn-primary">
              Bayar Merchant (Rp 15.000)
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
