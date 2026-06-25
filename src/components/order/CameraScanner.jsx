import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';

// How many milliseconds between frame grabs — 80ms ≈ 12 fps, low enough for CPU
const FRAME_INTERVAL = 30;

export function CameraScanner({ onScan, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const onScanRef = useRef(onScan); // stable ref so effect deps stay empty
  const [phase, setPhase] = useState('init'); // 'init' | 'live' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => { onScanRef.current = onScan; });

  useEffect(() => {
    let stopped = false;
    let stream = null;
    let frameTimer = null;

    async function start() {
      // Camera API is only available in secure contexts (HTTPS or localhost).
      // On plain HTTP (e.g. another device on the LAN), mediaDevices is undefined.
      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMsg(
          window.location.protocol === 'http:' && window.location.hostname !== 'localhost'
            ? 'Camera requires HTTPS.\n\nYou are accessing the app over HTTP on a network device. Open the app using https:// instead of http:// and accept the certificate warning in your browser.'
            : 'Camera access is not supported in this browser. Try Chrome or Safari, or use the physical barcode scanner.'
        );
        setPhase('error');
        return;
      }

      // 1. Request camera
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' }, // rear camera on phones
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (err) {
        if (stopped) return;
        setErrorMsg(
          err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
            ? 'Camera permission denied.\nPlease tap Allow when the browser asks, or enable camera access in your browser / device settings.'
            : err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError'
            ? 'No camera found on this device.'
            : err.name === 'NotReadableError'
            ? 'Camera is already in use by another app. Close it and try again.'
            : `Camera error: ${err.message}`
        );
        setPhase('error');
        return;
      }

      if (stopped) { stream.getTracks().forEach((t) => t.stop()); return; }

      // 2. Attach stream to video element
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      video.setAttribute('playsinline', ''); // required on iOS Safari
      video.setAttribute('muted', '');

      try {
        await video.play();
      } catch {
        if (!stopped) {
          setErrorMsg('Could not play camera stream. Try again.');
          setPhase('error');
        }
        return;
      }

      if (!stopped) {
        setPhase('live');
        scheduleFrame();
      }
    }

    function scheduleFrame() {
      if (stopped) return;
      frameTimer = setTimeout(processFrame, FRAME_INTERVAL);
    }

    function processFrame() {
      if (stopped) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;

      // Wait until video has actual pixel data
      if (!video || !canvas || video.readyState < HTMLVideoElement.HAVE_ENOUGH_DATA) {
        scheduleFrame();
        return;
      }

      const w = video.videoWidth;
      const h = video.videoHeight;
      if (!w || !h) { scheduleFrame(); return; }

      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(video, 0, 0, w, h);

      const imageData = ctx.getImageData(0, 0, w, h);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });

      if (code?.data) {
        stopped = true;
        stream?.getTracks().forEach((t) => t.stop());
        onScanRef.current(code.data.trim());
      } else {
        scheduleFrame();
      }
    }

    start();

    return () => {
      stopped = true;
      clearTimeout(frameTimer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleClose = () => {
    // Actual stream cleanup is handled by the useEffect return above
    onClose();
  };

  return (
    // Backdrop — click outside the card to close
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.82)' }}
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div className="bg-white rounded-2xl overflow-hidden w-full max-w-lg shadow-2xl">

        {/* Header — compact */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-700">Scan Product QR Code</h3>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 text-2xl cursor-pointer transition-colors"
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        {/* Camera view */}
        {phase === 'error' ? (
          <div className="px-6 py-10 text-center">
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                <line x1="3" y1="3" x2="21" y2="21" strokeLinecap="round" strokeWidth={1.5} />
              </svg>
            </div>
            <p className="font-semibold text-red-700 text-sm mb-2">Camera unavailable</p>
            <p className="text-xs text-slate-500 leading-relaxed whitespace-pre-line">{errorMsg}</p>
            <button
              onClick={handleClose}
              className="mt-5 px-5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-medium cursor-pointer transition-colors"
            >
              Close
            </button>
          </div>
        ) : (
          <div className="relative bg-black overflow-hidden" style={{ aspectRatio: '4/3' }}>
            {/* Live camera feed */}
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-cover"
              playsInline
              muted
            />

            {/* Hidden canvas for jsQR frame processing */}
            <canvas ref={canvasRef} className="hidden" />

            {/* Dimmed overlay + scanning frame guide */}
            {phase === 'live' && (
              <div className="absolute inset-0 flex items-center justify-center">
                {/* Dark surround */}
                <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.45)' }} />
                {/* Clear scanning window */}
                <div
                  className="relative z-10 rounded-2xl"
                  style={{
                    width: '80%',
                    aspectRatio: '1',
                    boxShadow: '0 0 0 9999px rgba(0,0,0,0.45)',
                    border: '2px solid rgba(255,255,255,0.85)',
                  }}
                >
                  {/* Corner accents */}
                  {[
                    'top-0 left-0 border-t-4 border-l-4 rounded-tl-xl',
                    'top-0 right-0 border-t-4 border-r-4 rounded-tr-xl',
                    'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-xl',
                    'bottom-0 right-0 border-b-4 border-r-4 rounded-br-xl',
                  ].map((cls) => (
                    <div key={cls} className={`absolute w-6 h-6 border-blue-400 ${cls}`} />
                  ))}
                </div>
              </div>
            )}

            {/* Starting spinner */}
            {phase === 'init' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900">
                <div className="w-9 h-9 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <p className="text-white text-sm">Starting camera&hellip;</p>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        {phase === 'live' && (
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500">
              QR code is detected automatically &mdash; no button press needed
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
