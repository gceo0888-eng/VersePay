import React, { useEffect, useMemo, useRef, useState } from 'react';
import { formatIDR } from '../utils/versePayFormat';

const SAMPLE_MERCHANTS = [
  'VERSEPAY|MERCHANT|KOPI-KENANGAN-01|15000',
  'VERSEPAY|MERCHANT|WARUNG-NUSANTARA|25000',
  'VERSEPAY|MERCHANT|MINIMARKET-JKT|45000',
];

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
  const [mode, setMode] = useState('scan'); // 'scan' | 'myqr'
  const [qrAmountDigits, setQrAmountDigits] = useState(
    wallet?.qrAmount ? String(wallet.qrAmount) : ''
  );
  const [uploadedPreview, setUploadedPreview] = useState('');
  const [uploadedPayload, setUploadedPayload] = useState('');
  const [scanStatus, setScanStatus] = useState('Siap memindai kode QRIS');
  const [scanning, setScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const scanTimerRef = useRef(null);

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

  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      if (mode !== 'scan' || uploadedPreview) {
        stopCamera();
        return;
      }
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setScanStatus('Kamera tidak tersedia, gunakan galeri atau simulasi');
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
        setScanStatus('Kamera aktif • arahkan ke kode QRIS');
      } catch {
        if (!cancelled) {
          setCameraActive(false);
          setScanStatus('Kamera nonaktif • upload QR atau simulasi scan');
        }
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [mode, uploadedPreview]);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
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
    const payload = `VERSEPAY|GALLERY|${cleanName || 'QR-IMAGE'}|20000`;

    setUploadedPreview(objectUrl);
    setUploadedPayload(payload);
    setScanStatus(`QR galeri terbaca: ${file.name}`);
  }

  function handleSimulateScanSuccess() {
    if (scanning) return;
    setScanning(true);
    setScanStatus('Memverifikasi payload QRIS...');

    const pickedPayload =
      uploadedPayload ||
      SAMPLE_MERCHANTS[Math.floor(Math.random() * SAMPLE_MERCHANTS.length)];

    scanTimerRef.current = setTimeout(() => {
      setScanning(false);
      setScanStatus(`Terdeteksi: ${pickedPayload}`);
      onScanPay?.(pickedPayload);
    }, 650);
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
          onClick={() => setMode('scan')}
        >
          Scan QRIS
        </button>
        <button
          type="button"
          className={`lg-chip ${mode === 'myqr' ? 'is-active' : ''}`}
          onClick={() => setMode('myqr')}
        >
          QRIS Saya
        </button>
      </div>

      {mode === 'scan' ? (
        <section className="lg-surface vp-scanner-card">
          <div className="vp-scanner-frame" role="region" aria-label="Simulasi kamera QRIS">
            {uploadedPreview ? (
              <img
                src={uploadedPreview}
                alt="Preview QR dari galeri"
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

          <div className="vp-scanner-status">{scanStatus}</div>
          {uploadedPayload && (
            <div className="vp-scanner-payload">{uploadedPayload}</div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleGalleryUpload}
          />

          <div className="vp-scanner-actions">
            <button
              type="button"
              className="lg-btn-secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              Upload QR dari Galeri
            </button>
            <button
              type="button"
              className="lg-btn-primary"
              disabled={scanning}
              onClick={handleSimulateScanSuccess}
            >
              {scanning ? 'Memindai...' : 'Simulasi Scan Berhasil'}
            </button>
          </div>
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

          <div style={{ fontSize: 12, color: 'var(--lg-muted)', textAlign: 'center', wordBreak: 'break-all' }}>
            {myQrPayload}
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
    </div>
  );
}
