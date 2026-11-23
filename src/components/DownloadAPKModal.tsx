import React, { useState } from 'react';
import { Smartphone, Download, Check, X, QrCode, ShieldCheck, Sparkles, ExternalLink } from 'lucide-react';
import { playWaterDropSound, playSuccessChime } from '../utils/audio';

interface DownloadAPKModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DownloadAPKModal: React.FC<DownloadAPKModalProps> = ({ isOpen, onClose }) => {
  const [downloaded, setDownloaded] = useState(false);
  const [showQR, setShowQR] = useState(false);

  if (!isOpen) return null;

  // Compute the current absolute URL for the APK file so the QR code can be scanned by a phone
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const apkDownloadUrl = `${currentOrigin}/findlyAI.apk`;
  // Standard Google Charts QR API or SVG QR with chrome & pearl white palette
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(apkDownloadUrl)}&bgcolor=FAFCFF&color=293B59`;

  const handleDownload = () => {
    playSuccessChime();
    setDownloaded(true);
    // Programmatically trigger download of findlyAI.apk
    const link = document.createElement('a');
    link.href = '/findlyAI.apk';
    link.download = 'findlyAI.apk';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#293B59]/40 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-md my-6 rounded-3xl liquid-glass-elevated border border-white/95 shadow-2xl p-6 overflow-hidden">
        {/* Glow backdrop */}
        <div className="absolute top-0 right-0 -mr-12 -mt-12 w-48 h-48 rounded-full bg-gradient-to-br from-[#83CFFF]/20 to-[#B9B5FF]/20 blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[#DCE5F2]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center font-bold text-sm shadow-md water-shimmer">
              <Smartphone className="w-5 h-5 text-[#83CFFF]" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#293B59]">
                Download findlyAI.apk
              </h3>
              <p className="text-xs text-[#647DAB]">Android Package • Version 1.0.0</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] flex items-center justify-center transition border border-[#DCE5F2]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* Main Download Card */}
          <div className="p-4 rounded-3xl liquid-glass border border-white/90 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#DCE5F2] to-[#B9B5FF]/30 text-[#293B59] mx-auto flex items-center justify-center shadow-xs border border-white">
              <Download className="w-6 h-6 animate-bounce text-[#293B59]" />
            </div>

            <div>
              <span className="text-xs font-black text-[#293B59] block">
                findlyAI.apk
              </span>
              <span className="text-[11px] text-[#647DAB]">
                For Android 8.0+ (ARM64 / x86_64)
              </span>
            </div>

            <button
              onClick={handleDownload}
              className="w-full py-3 px-4 rounded-2xl liquid-glass-chrome text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg hover:shadow-xl active:scale-95 transition-all water-shimmer"
            >
              <Download className="w-4 h-4 text-[#83CFFF]" />
              <span>{downloaded ? 'Downloading findlyAI.apk again' : 'Download findlyAI.apk Now'}</span>
            </button>

            {downloaded && (
              <div className="p-2.5 rounded-xl bg-white/90 text-[#293B59] text-xs font-semibold flex items-center justify-center gap-1.5 animate-in fade-in border border-[#DCE5F2]">
                <Check className="w-4 h-4 text-[#647DAB]" />
                <span>Download started! Check your notifications / Downloads.</span>
              </div>
            )}
          </div>

          {/* Toggle: Scan QR on Phone */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                playWaterDropSound();
                setShowQR(!showQR);
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-white/90 hover:bg-white text-[#293B59] text-xs font-bold flex items-center justify-center gap-2 border border-[#DCE5F2] shadow-xs transition"
            >
              <QrCode className="w-4 h-4 text-[#647DAB]" />
              <span>{showQR ? 'Hide Phone QR Code' : 'Scan QR Code on Phone to Download'}</span>
            </button>

            {showQR && (
              <div className="mt-3 p-4 rounded-3xl bg-white/95 border border-[#DCE5F2] text-center animate-in fade-in space-y-2">
                <p className="text-xs text-[#293B59] font-bold">
                  Point your Android phone camera at this QR code:
                </p>
                <div className="flex justify-center p-2 bg-[#FAFCFF] rounded-2xl shadow-inner w-fit mx-auto border border-[#DCE5F2]">
                  <img
                    src={qrCodeUrl}
                    alt="Scan to download findlyAI.apk"
                    className="w-44 h-44 object-contain"
                  />
                </div>
                <p className="text-[11px] text-[#647DAB]">
                  Instantly downloads <code className="font-mono font-bold text-[#293B59]">findlyAI.apk</code> straight onto your phone!
                </p>
              </div>
            )}
          </div>

          {/* Simple 3-step Android Installation Guide */}
          <div className="p-4 rounded-3xl bg-white/80 border border-[#DCE5F2] space-y-2 text-xs">
            <h4 className="font-bold text-[#293B59] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#647DAB]" />
              <span>How to Install on Android</span>
            </h4>
            <ol className="list-decimal list-inside space-y-1 text-[#293B59]/80 text-[11px] leading-relaxed">
              <li>Tap the downloaded <strong>findlyAI.apk</strong> file.</li>
              <li>When prompted, toggle <strong>"Allow from this source"</strong>.</li>
              <li>Tap <strong>Install</strong>, then open Findly!</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
