import React, { useEffect, useRef, useState } from 'react';

export default function QrisView({ wallet, onGenerateQr, onScanPay }) {
  const [mode, setMode] = useState('my-qr'); // 'my-qr' | 'scan'
  const [qrAmount, setQrAmount] = useState('');
  const [facingMode, setFacingMode] = useState('environment');
  const [camError, setCamError] = useState('');
  const [scannedPayload, setScannedPayload] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    let active = true;
    let rafId = 0;

    async function stopCamera() {
      if (rafId) cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    }

    async function startCamera() {
      setCamError('');
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamError('Kamera tidak didukung di browser ini. Gunakan HTTPS atau input payload manual.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const Detector = window.BarcodeDetector;
        if (Detector) {
          const detector = new Detector({ formats: ['qr_code'] });
          const tick = async () => {
            if (!active || !videoRef.current) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes && codes.length > 0 && codes[0].rawValue) {
                setScannedPayload(codes[0].rawValue);
                return;
              }
            } catch {
              // Lanjut ke frame berikutnya
            }
            rafId = requestAnimationFrame(tick);
          };
          rafId = requestAnimationFrame(tick);
        }
      } catch {
        setCamError('Izin kamera ditolak atau tidak tersedia. Pastikan akses via HTTPS.');
      }
    }

    if (mode === 'scan') {
      void startCamera();
    } else {
      void stopCamera();
    }

    return () => {
      active = false;
      void stopCamera();
    };
  }, [mode, facingMode]);

  const qrValue = wallet.qrPayload || `VERSEPAY|${wallet.walletId}|STATIC`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <h1 className="lg-large-title">QRIS</h1>
        <p className="lg-subtitle">
          {mode === 'my-qr' ? 'Tunjukkan QRIS milikmu untuk menerima pembayaran' : 'Arahkan kamera ke QRIS merchant'}
        </p>
      </div>

      {mode === 'my-qr' ? (
        <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
          <div
            style={{
              width: 210,
              height: 210,
              borderRadius: 24,
              background: '#ffffff',
              border: '1px solid var(--lg-border)',
              display: 'grid',
              placeItems: 'center',
              padding: 16,
              textAlign: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--lg-blue)', marginBottom: 6 }}>
                QRIS • {wallet.walletId}
              </div>
              <div style={{ fontSize: 12, wordBreak: 'break-all', color: 'var(--lg-text)' }}>{qrValue}</div>
            </div>
          </div>

          <input
            className="lg-input"
            type="number"
            min="0"
            value={qrAmount}
            onChange={(e) => setQrAmount(e.target.value)}
            placeholder="Nominal dinamis (opsional, mis. 20000)"
          />
          <button
            type="button"
            className="lg-btn-primary"
            style={{ width: '100%' }}
            onClick={() => onGenerateQr?.(Number(qrAmount || 0))}
          >
            Perbarui QRIS
          </button>
        </section>
      ) : (
        <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              position: 'relative',
              borderRadius: 20,
              overflow: 'hidden',
              background: '#0f172a',
              minHeight: 250,
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              style={{ width: '100%', height: 260, objectFit: 'cover', display: camError ? 'none' : 'block' }}
            />
            {camError && (
              <div style={{ color: '#fff', padding: 16, fontSize: 13, textAlign: 'center' }}>{camError}</div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="lg-btn-secondary"
              style={{ flex: 1 }}
              onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            >
              Ganti Kamera ({facingMode === 'environment' ? 'Belakang' : 'Depan'})
            </button>
          </div>

          <input
            className="lg-input"
            value={scannedPayload}
            onChange={(e) => setScannedPayload(e.target.value)}
            placeholder="Hasil scan QRIS / tempel kode merchant"
          />
          <button
            type="button"
            className="lg-btn-primary"
            onClick={() => {
              onScanPay?.(scannedPayload || `QRIS-MERCHANT-${Date.now()}`);
              setScannedPayload('');
            }}
          >
            Bayar QRIS (Rp 15.000)
          </button>
        </section>
      )}

      {/* Floating switcher di bawah untuk pindah QRIS <-> Scan Kamera */}
      <div className="lg-qris-switcher-wrap">
        <div className="lg-qris-switcher" role="tablist" aria-label="Mode QRIS">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'my-qr'}
            className={`lg-qris-switch-btn ${mode === 'my-qr' ? 'is-active' : ''}`}
            onClick={() => setMode('my-qr')}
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
    </div>
  );
}
