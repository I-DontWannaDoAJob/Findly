import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, X, Image as ImageIcon, Sparkles, Check, AlertCircle } from 'lucide-react';
import { playCameraShutterSound, playWaterDropSound } from '../utils/audio';

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (imageDataUrl: string) => void;
  title?: string;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  onClose,
  onCapture,
  title = 'Capture Photo',
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  // Start camera stream
  const startCamera = async (mode: 'environment' | 'user') => {
    try {
      setCameraError(null);
      // Stop old tracks
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Camera API is not supported on this browser or context.');
        setHasPermission(false);
        return;
      }

      const newStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      setStream(newStream);
      setHasPermission(true);

      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
        videoRef.current.play().catch(() => {});
      }
    } catch (err: unknown) {
      console.warn('Camera access issue:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unable to access camera';
      if (errorMessage.includes('Permission') || errorMessage.includes('NotAllowedError')) {
        setCameraError('Camera permission was not granted. Please allow camera access in your browser or choose a file from your device.');
      } else {
        setCameraError('Live camera not detected or busy. You can choose a photo from your gallery below.');
      }
      setHasPermission(false);
    }
  };

  useEffect(() => {
    if (isOpen && !capturedImage) {
      startCamera(facingMode);
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [isOpen, facingMode]);

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      setStream(null);
    }
  };

  const handleClose = () => {
    stopCamera();
    setCapturedImage(null);
    onClose();
  };

  const toggleCameraFacing = () => {
    playWaterDropSound();
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    playCameraShutterSound();
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 150);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Flip horizontally if front facing camera
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setCapturedImage(dataUrl);
    stopCamera();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    playWaterDropSound();
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setCapturedImage(result);
      stopCamera();
    };
    reader.readAsDataURL(file);
  };

  const confirmCaptured = () => {
    if (capturedImage) {
      playWaterDropSound();
      onCapture(capturedImage);
      handleClose();
    }
  };

  const retakePhoto = () => {
    playWaterDropSound();
    setCapturedImage(null);
    startCamera(facingMode);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#293B59]/40 backdrop-blur-md animate-in fade-in duration-200">
      {/* Hidden working canvas for video frames */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Hidden file input for native gallery/camera picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Shutter flash overlay */}
      {isFlashing && (
        <div className="fixed inset-0 z-60 bg-white pointer-events-none transition-opacity duration-150" />
      )}

      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl liquid-glass-elevated border border-white/95 shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#DCE5F2] bg-white/80 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#DCE5F2] to-[#B9B5FF]/30 flex items-center justify-center text-[#293B59] border border-white">
              <Camera className="w-4 h-4 text-[#83CFFF]" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#293B59]">{title}</h3>
              <p className="text-[11px] text-[#647DAB]">Crystal-clear lens capture</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] flex items-center justify-center transition border border-[#DCE5F2]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Viewport Area */}
        <div className="relative flex-1 min-h-[340px] max-h-[480px] bg-slate-900 flex items-center justify-center overflow-hidden">
          {capturedImage ? (
            <div className="relative w-full h-full flex items-center justify-center bg-black">
              <img
                src={capturedImage}
                alt="Captured Preview"
                className="w-full h-full object-contain"
              />
              <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#293B59]/90 backdrop-blur-md text-white text-xs font-bold flex items-center gap-1.5 shadow-md border border-white/30">
                <Sparkles className="w-3.5 h-3.5 text-[#83CFFF]" />
                <span>Captured Perfectly</span>
              </div>
            </div>
          ) : cameraError ? (
            <div className="px-6 py-8 text-center flex flex-col items-center max-w-sm">
              <div className="w-14 h-14 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center mb-3">
                <AlertCircle className="w-7 h-7" />
              </div>
              <h4 className="text-white font-extrabold text-base mb-1">Camera Stream Inactive</h4>
              <p className="text-[#DCE5F2] text-xs mb-5">{cameraError}</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-5 py-2.5 rounded-xl liquid-glass-chrome text-white text-sm font-bold flex items-center gap-2 shadow-lg active:scale-95 transition-transform"
              >
                <ImageIcon className="w-4 h-4 text-[#83CFFF]" />
                <span>Choose Photo from Device</span>
              </button>
            </div>
          ) : (
            <div className="relative w-full h-full flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
              />

              {/* Watermark grid overlay */}
              <div className="absolute inset-0 pointer-events-none border-[1.5px] border-white/20 m-6 rounded-2xl flex items-center justify-center">
                <div className="w-12 h-12 border border-[#83CFFF]/40 rounded-full" />
              </div>

              {/* Camera Switch button */}
              <button
                type="button"
                onClick={toggleCameraFacing}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md text-white flex items-center justify-center transition-all active:scale-90"
                title="Switch Camera (Front/Rear)"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Controls footer */}
        <div className="p-4 bg-white/90 backdrop-blur-lg border-t border-[#DCE5F2] flex items-center justify-between gap-3">
          {capturedImage ? (
            <>
              <button
                type="button"
                onClick={retakePhoto}
                className="flex-1 py-2.5 px-4 rounded-xl liquid-glass text-[#293B59] font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#F2F6FC] transition border border-[#DCE5F2]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retake</span>
              </button>
              <button
                type="button"
                onClick={confirmCaptured}
                className="flex-1 py-2.5 px-4 rounded-xl liquid-glass-chrome text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md active:scale-95 transition"
              >
                <Check className="w-4 h-4 text-[#83CFFF]" />
                <span>Use This Photo</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="py-2.5 px-3.5 rounded-xl bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] text-xs font-bold flex items-center gap-1.5 transition border border-[#DCE5F2]"
              >
                <ImageIcon className="w-4 h-4 text-[#647DAB]" />
                <span className="hidden sm:inline">Gallery</span>
              </button>

              {/* Liquid Chrome Shutter Button */}
              <button
                type="button"
                onClick={capturePhoto}
                disabled={!!cameraError}
                className={`relative group w-16 h-16 rounded-full flex items-center justify-center transition-transform active:scale-90 ${
                  cameraError ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                }`}
                title="Capture Memory"
              >
                <div className="absolute inset-0 rounded-full bg-[#83CFFF]/20 animate-ping group-hover:bg-[#83CFFF]/30" />
                <div className="w-14 h-14 rounded-full border-2 border-[#647DAB] flex items-center justify-center p-1 bg-white/95 shadow-md">
                  <div className="w-full h-full rounded-full liquid-glass-chrome" />
                </div>
              </button>

              <div className="w-16 flex justify-end">
                <button
                  type="button"
                  onClick={handleClose}
                  className="py-2.5 px-3 text-xs font-bold text-[#647DAB] hover:text-[#293B59] transition"
                >
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
