import React, { useEffect, useRef, useState } from 'react';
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

export default function QrisView({ wallet, onGenerateQr, onScanPay }) {
  const [mode, setMode] = useState('show'); // 'show' | 'scan'
  const [qrAmount, setQrAmount] = useState(
    wallet?.qrAmount && Number(wallet.qrAmount) > 0 ? String(wallet.qrAmount) : ''
  );
  const [dynamicAmount, setDynamicAmount] = useState(() => {
    const raw = Number(wallet?.qrAmount || 0);
    return raw > 0 ? raw : 0;
  });
  const [merchantCode, setMerchantCode] = useState('WARUNG-KOPI-VERSEPAY-01');
  const [cameraStatus, setCameraStatus] = useState('Menyiapkan kamera...');
  const videoRef = useRef(null);

  const isDynamic = dynamicAmount > 0;
  const payload = isDynamic
    ? `VERSEPAY|${wallet?.walletId || 'VP-8820-9012'}|DYNAMIC|${dynamicAmount}`
    : wallet?.qrPayload || `VERSEPAY|${wallet?.walletId || 'VP-8820-9012'}|STATIC`;
  const matrix = buildQrMatrix(payload);

  useEffect(() => {
    const raw = Number(wallet?.qrAmount || 0);
    if (raw > 0) {
      setDynamicAmount(raw);
      setQrAmount(String(raw));
    }
  }, [wallet?.qrAmount]);

  useEffect(() => {
    if (mode !== 'scan') return undefined;
    let stream = null;
    let cancelled = false;

    async function startCamera() {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setCameraStatus('Kamera tidak tersedia — mode simulasi QR aktif');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraStatus('Arahkan QRIS ke dalam kotak persegi');
      } catch {
        setCameraStatus('Izin kamera ditolak — gunakan kode merchant di bawah');
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [mode]);

  function handleCreateDynamic() {
    const val = Math.max(0, Number(qrAmount || 0));
    setDynamicAmount(val);
    onGenerateQr?.(val);
  }

  function handleResetStatic() {
    setDynamicAmount(0);
    setQrAmount('');
    onGenerateQr?.(0);
  }

  return (
    <div className="lg-view-enter">
      <div>
        <h1 className="lg-large-title">QRIS</h1>
        <p className="lg-subtitle">Tunjukkan kode QRIS atau pindai merchant untuk bayar</p>
      </div>

      <div className="lg-qris-inline-wrap">
        <div className="lg-qris-switcher" role="tablist" aria-label="Mode QRIS">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'show'}
            className={`lg-qris-switch-btn ${mode === 'show' ? 'is-active' : ''}`}
            onClick={() => setMode('show')}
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

      {mode === 'show' ? (
        <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
          <div className="lg-qr-frame">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${matrix.size}, 10px)`,
                gap: 0,
                width: matrix.size * 10,
                height: matrix.size * 10,
              }}
            >
              {matrix.cells.map((dark, idx) => (
                <div
                  key={idx}
                  style={{
                    width: 10,
                    height: 10,
                    background: dark ? '#0b1324' : '#ffffff',
                  }}
                />
              ))}
            </div>
            <div className="lg-qr-center-badge">VP</div>
          </div>

          {isDynamic ? (
            <div
              style={{
                fontWeight: 900,
                fontSize: 26,
                color: 'var(--lg-blue)',
                fontVariantNumeric: 'tabular-nums',
                textAlign: 'center',
              }}
            >
              {formatIDR(dynamicAmount)}
            </div>
          ) : (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 15 }}>{wallet?.owner || 'VersePay User'}</div>
              <div style={{ fontSize: 12, color: 'var(--lg-muted)' }}>{payload}</div>
            </div>
          )}

          <div style={{ width: '100%', display: 'flex', gap: 8 }}>
            <input
              type="number"
              min="0"
              className="lg-input"
              placeholder="Nominal dinamis (opsional)"
              value={qrAmount}
              onChange={(e) => setQrAmount(e.target.value)}
            />
            <button
              type="button"
              className="lg-btn-primary"
              onClick={handleCreateDynamic}
            >
              Buat
            </button>
          </div>

          {isDynamic && (
            <button
              type="button"
              className="lg-btn-secondary"
              style={{ width: '100%' }}
              onClick={handleResetStatic}
            >
              Kembali ke QRIS Statis
            </button>
          )}
        </section>
      ) : (
        <section className="lg-surface" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="vp-scanner-square">
            <video ref={videoRef} className="lg-scan-video" playsInline muted />
            <div className="vp-scanner-vignette" />
            <div className="vp-scanner-box">
              <span className="vp-corner vp-corner--tl" />
              <span className="vp-corner vp-corner--tr" />
              <span className="vp-corner vp-corner--bl" />
              <span className="vp-corner vp-corner--br" />
              <div className="vp-scan-beam" />
            </div>
            <div className="vp-scanner-caption">{cameraStatus}</div>
          </div>

          <input
            type="text"
            className="lg-input"
            value={merchantCode}
            onChange={(e) => setMerchantCode(e.target.value)}
            placeholder="Kode merchant QRIS"
          />

          <button
            type="button"
            className="lg-btn-primary"
            onClick={() => onScanPay?.(merchantCode.trim() || 'MERCHANT-QRIS')}
          >
            Bayar Merchant ({formatIDR(15000)})
          </button>
        </section>
      )}
    </div>
  );
}
 
