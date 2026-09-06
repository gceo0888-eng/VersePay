import { useEffect, useState, useRef } from 'react'
import api from '../api/axios'
import jsQR from 'jsqr'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { QrCode, Camera, X, Share2, Download } from 'lucide-react'

export default function QR() {
  const [qrImage, setQrImage] = useState(null)
  const [loading, setLoading] = useState(true)
  const [scanning, setScanning] = useState(false)
  const [tab, setTab] = useState('my-qr') // 'my-qr' or 'scan'
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const scanningRef = useRef(false)
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/api/wallet/qr')
      .then((res) => setQrImage(res.data.data?.qrCode))
      .catch(() => {})
      .finally(() => setLoading(false))

    return () => stopCamera()
  }, [])

  const startCamera = async () => {
    setScanning(true)
    scanningRef.current = true
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
        requestAnimationFrame(scanFrame)
      }
    } catch {
      toast.error('Camera access denied')
      setScanning(false)
      scanningRef.current = false
    }
  }

  const stopCamera = () => {
    scanningRef.current = false
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setScanning(false)
  }

  const scanFrame = () => {
    if (!videoRef.current || !canvasRef.current || !scanningRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const code = jsQR(imageData.data, imageData.width, imageData.height)
      if (code && code.data) {
        stopCamera()
        toast.success(`Scanned: ${code.data}`)
        navigate(`/send?to=${encodeURIComponent(code.data)}`)
        return
      }
    }
    requestAnimationFrame(scanFrame)
  }

  return (
    <div className="max-w-lg mx-auto space-y-4">
      {/* Tab switcher */}
      <div className="bg-white rounded-2xl border border-gray-100 p-1.5">
        <div className="flex bg-gray-100 rounded-xl p-1">
          <button onClick={() => { setTab('my-qr'); stopCamera() }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
              tab === 'my-qr' ? 'bg-white text-orb-800 shadow-sm' : 'text-gray-500'
            }`}>
            <QrCode className="w-4 h-4" /> My QR
          </button>
          <button onClick={() => { setTab('scan'); startCamera() }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
              tab === 'scan' ? 'bg-white text-orb-800 shadow-sm' : 'text-gray-500'
            }`}>
            <Camera className="w-4 h-4" /> Scan & Pay
          </button>
        </div>
      </div>

      {/* My QR Tab */}
      {tab === 'my-qr' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 text-center">
          <div className="w-12 h-12 bg-orb-50 text-orb-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <QrCode className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">Your Payment QR</h3>
          <p className="text-sm text-gray-500 mb-6">Anyone can scan this to send you money</p>

          {loading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orb-600"></div>
            </div>
          ) : qrImage ? (
            <div className="bg-white border-2 border-gray-100 rounded-2xl p-4 inline-block mx-auto">
              <img src={`data:image/png;base64,${qrImage}`} alt="Wallet QR Code"
                className="w-52 h-52 sm:w-60 sm:h-60" />
            </div>
          ) : (
            <div className="py-10">
              <p className="text-sm text-gray-400">QR code not available in demo mode</p>
            </div>
          )}

          <p className="text-xs text-gray-400 mt-4">Share this code to receive instant payments</p>
        </motion.div>
      )}

      {/* Scan Tab */}
      {tab === 'scan' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {scanning ? (
            <div className="relative">
              {/* Camera feed */}
              <div className="relative aspect-square bg-black">
                <video ref={videoRef} className="w-full h-full object-cover" />
                {/* Scan overlay */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-56 h-56 sm:w-64 sm:h-64 border-2 border-white/50 rounded-2xl relative">
                    <div className="absolute top-0 left-0 w-6 h-6 border-t-3 border-l-3 border-orb-400 rounded-tl-lg"></div>
                    <div className="absolute top-0 right-0 w-6 h-6 border-t-3 border-r-3 border-orb-400 rounded-tr-lg"></div>
                    <div className="absolute bottom-0 left-0 w-6 h-6 border-b-3 border-l-3 border-orb-400 rounded-bl-lg"></div>
                    <div className="absolute bottom-0 right-0 w-6 h-6 border-b-3 border-r-3 border-orb-400 rounded-br-lg"></div>
                  </div>
                </div>
              </div>
              <canvas ref={canvasRef} className="hidden" />

              <div className="p-4 text-center">
                <p className="text-sm text-gray-500 mb-3">Point your camera at a QR code</p>
                <button onClick={() => { stopCamera(); setTab('my-qr') }}
                  className="px-6 py-2.5 bg-gray-100 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-200 transition-colors flex items-center gap-2 mx-auto">
                  <X className="w-4 h-4" /> Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center">
              <Camera className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500 mb-4">Camera starting...</p>
            </div>
          )}
        </motion.div>
      )}
    </div>
  )
}
