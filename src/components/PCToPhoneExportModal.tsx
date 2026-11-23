import React, { useState } from 'react';
import {
  Smartphone,
  Download,
  QrCode,
  Cable,
  FolderArchive,
  Check,
  X,
  ExternalLink,
  Laptop,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { playWaterDropSound, playSuccessChime } from '../utils/audio';

interface PCToPhoneExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PCToPhoneExportModal: React.FC<PCToPhoneExportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeMethod, setActiveMethod] = useState<'qr' | 'usb' | 'studio'>('qr');
  const [downloadedApk, setDownloadedApk] = useState(false);
  const [downloadedZip, setDownloadedZip] = useState(false);

  if (!isOpen) return null;

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const apkDownloadUrl = `${currentOrigin}/findlyAI.apk`;

  // QR Code pointing to the app or APK download with chrome & pearl white palette
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(
    apkDownloadUrl
  )}&bgcolor=FAFCFF&color=293B59`;

  const handleDownloadApk = () => {
    playSuccessChime();
    setDownloadedApk(true);
    const link = document.createElement('a');
    link.href = '/findlyAI.apk';
    link.download = 'findlyAI.apk';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => setDownloadedApk(false), 5000);
  };

  const handleDownloadProjectZip = () => {
    playSuccessChime();
    setDownloadedZip(true);
    const link = document.createElement('a');
    link.href = '/findly-android-project.zip';
    link.download = 'findly-android-project.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => setDownloadedZip(false), 5000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#293B59]/40 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-2xl my-6 rounded-3xl liquid-glass-elevated border border-white/95 shadow-2xl p-6 sm:p-7 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Ambient lighting */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-60 h-60 rounded-full bg-gradient-to-br from-[#83CFFF]/20 to-[#B9B5FF]/20 blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#DCE5F2] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center shadow-md water-shimmer">
              <Laptop className="w-5 h-5 text-[#83CFFF]" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-[#293B59] tracking-tight flex items-center gap-2">
                <span>Export Findly to Your Phone</span>
                <span className="text-[10px] bg-[#DCE5F2]/70 text-[#293B59] px-2 py-0.5 rounded-full font-bold border border-white">
                  PC Guide
                </span>
              </h3>
              <p className="text-xs text-[#647DAB] font-medium">
                Choose the easiest way to get the app from your PC to your phone
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] flex items-center justify-center transition border border-[#DCE5F2]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Export Method Tabs */}
        <div className="grid grid-cols-3 gap-2 mt-4 shrink-0">
          <button
            onClick={() => {
              playWaterDropSound();
              setActiveMethod('qr');
            }}
            className={`p-3 rounded-2xl text-center transition flex flex-col items-center gap-1.5 border ${
              activeMethod === 'qr'
                ? 'liquid-glass-chrome text-white shadow-md border-white/80'
                : 'liquid-glass text-[#293B59] hover:bg-[#F2F6FC] border-white/80'
            }`}
          >
            <QrCode className="w-5 h-5" />
            <span className="text-xs font-black leading-tight">1. Scan QR Code</span>
            <span className={`text-[10px] ${activeMethod === 'qr' ? 'text-[#83CFFF]' : 'text-[#647DAB]'}`}>
              Fastest (No Cable)
            </span>
          </button>

          <button
            onClick={() => {
              playWaterDropSound();
              setActiveMethod('usb');
            }}
            className={`p-3 rounded-2xl text-center transition flex flex-col items-center gap-1.5 border ${
              activeMethod === 'usb'
                ? 'liquid-glass-chrome text-white shadow-md border-white/80'
                : 'liquid-glass text-[#293B59] hover:bg-[#F2F6FC] border-white/80'
            }`}
          >
            <Cable className="w-5 h-5" />
            <span className="text-xs font-black leading-tight">2. USB Cable</span>
            <span className={`text-[10px] ${activeMethod === 'usb' ? 'text-[#83CFFF]' : 'text-[#647DAB]'}`}>
              Copy APK to Phone
            </span>
          </button>

          <button
            onClick={() => {
              playWaterDropSound();
              setActiveMethod('studio');
            }}
            className={`p-3 rounded-2xl text-center transition flex flex-col items-center gap-1.5 border ${
              activeMethod === 'studio'
                ? 'liquid-glass-chrome text-white shadow-md border-white/80'
                : 'liquid-glass text-[#293B59] hover:bg-[#F2F6FC] border-white/80'
            }`}
          >
            <FolderArchive className="w-5 h-5" />
            <span className="text-xs font-black leading-tight">3. Android Studio</span>
            <span className={`text-[10px] ${activeMethod === 'studio' ? 'text-[#83CFFF]' : 'text-[#647DAB]'}`}>
              Full Source ZIP
            </span>
          </button>
        </div>

        {/* Tab 1: Scan QR Code with Phone */}
        <div className="mt-4 flex-1 overflow-y-auto no-scrollbar space-y-4">
          {activeMethod === 'qr' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-5 rounded-3xl bg-white/85 border border-[#DCE5F2] flex flex-col sm:flex-row items-center gap-6 shadow-sm">
                {/* QR Display */}
                <div className="p-3 bg-white rounded-2xl border-2 border-[#DCE5F2] shadow-md shrink-0">
                  <img
                    src={qrCodeUrl}
                    alt="Scan to download findlyAI.apk on Phone"
                    className="w-48 h-48 object-contain"
                  />
                </div>

                <div className="space-y-3 text-left">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCE5F2]/60 text-[#293B59] text-xs font-bold border border-white">
                    <Sparkles className="w-3.5 h-3.5 text-[#647DAB]" />
                    <span>Instant Wireless Phone Export</span>
                  </div>

                  <h4 className="text-base font-black text-[#293B59]">
                    Scan with Your Phone Camera
                  </h4>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#293B59]/90 leading-relaxed font-normal">
                    <li>Open the <strong>Camera</strong> app on your Android phone.</li>
                    <li>Point your phone at the QR code on your PC screen.</li>
                    <li>Tap the popup banner to download <strong>findlyAI.apk</strong> directly onto your phone.</li>
                    <li>Tap the notification to install!</li>
                  </ol>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => handleDownloadApk()}
                      className="text-xs font-bold text-[#647DAB] hover:text-[#293B59] flex items-center gap-1 underline underline-offset-2"
                    >
                      <span>Also download findlyAI.apk to this PC</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: USB Cable Transfer */}
          {activeMethod === 'usb' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-5 rounded-3xl bg-white/85 border border-[#DCE5F2] space-y-4 shadow-sm">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h4 className="text-sm font-extrabold text-[#293B59]">
                      Step 1: Download findlyAI.apk onto your PC
                    </h4>
                    <p className="text-xs text-[#647DAB]">
                      Save the installer file to your PC's Downloads folder
                    </p>
                  </div>

                  <button
                    onClick={handleDownloadApk}
                    className="py-2 px-4 rounded-xl liquid-glass-chrome text-white text-xs font-bold flex items-center gap-2 shadow-md hover:shadow-lg active:scale-95 transition"
                  >
                    <Download className="w-4 h-4 text-[#83CFFF]" />
                    <span>{downloadedApk ? 'findlyAI.apk Downloaded!' : 'Download findlyAI.apk'}</span>
                  </button>
                </div>

                <div className="pt-2 border-t border-[#DCE5F2] space-y-3">
                  <h4 className="text-sm font-extrabold text-[#293B59]">
                    Step 2: Transfer &amp; Install on Your Phone
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3.5 rounded-2xl bg-white border border-[#DCE5F2] shadow-xs">
                      <div className="w-7 h-7 rounded-xl bg-[#DCE5F2] text-[#293B59] flex items-center justify-center font-bold text-xs mb-2">
                        1
                      </div>
                      <div className="font-bold text-[#293B59] mb-1">Connect USB</div>
                      <p className="text-[11px] text-[#293B59]/80 leading-relaxed">
                        Plug your phone into your PC. On your phone screen, tap the USB notification and select <strong>"File Transfer / MTP"</strong>.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-white border border-[#DCE5F2] shadow-xs">
                      <div className="w-7 h-7 rounded-xl bg-[#DCE5F2] text-[#293B59] flex items-center justify-center font-bold text-xs mb-2">
                        2
                      </div>
                      <div className="font-bold text-[#293B59] mb-1">Drag &amp; Drop</div>
                      <p className="text-[11px] text-[#293B59]/80 leading-relaxed">
                        Open File Explorer on PC, go to your phone, and copy <strong>findlyAI.apk</strong> into your phone's <strong>Download</strong> folder.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-white border border-[#DCE5F2] shadow-xs">
                      <div className="w-7 h-7 rounded-xl bg-[#DCE5F2] text-[#293B59] flex items-center justify-center font-bold text-xs mb-2">
                        3
                      </div>
                      <div className="font-bold text-[#293B59] mb-1">Tap &amp; Install</div>
                      <p className="text-[11px] text-[#293B59]/80 leading-relaxed">
                        On your phone, open <strong>Files</strong> or <strong>My Files</strong>, tap <strong>findlyAI.apk</strong>, and tap <strong>Install</strong>.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Native Android Studio Project ZIP */}
          {activeMethod === 'studio' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-5 rounded-3xl bg-white/85 border border-[#DCE5F2] space-y-4 shadow-sm">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h4 className="text-sm font-extrabold text-[#293B59]">
                      Complete Android Studio Project (.zip)
                    </h4>
                    <p className="text-xs text-[#647DAB]">
                      Contains Kotlin, Jetpack Compose, Room DB, CameraX, and Gradle configs
                    </p>
                  </div>

                  <button
                    onClick={handleDownloadProjectZip}
                    className="py-2 px-4 rounded-xl liquid-glass-chrome text-white text-xs font-bold flex items-center gap-2 shadow-md hover:shadow-lg active:scale-95 transition"
                  >
                    <FolderArchive className="w-4 h-4 text-[#83CFFF]" />
                    <span>{downloadedZip ? 'Project ZIP Downloaded!' : 'Download Project ZIP'}</span>
                  </button>
                </div>

                <div className="pt-2 border-t border-[#DCE5F2] space-y-2 text-xs">
                  <h5 className="font-bold text-[#293B59]">How to Run on Phone from Android Studio:</h5>
                  <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-[#293B59]/80 leading-relaxed">
                    <li>Unzip <strong>findly-android-project.zip</strong> on your PC.</li>
                    <li>Open <strong>Android Studio</strong> on your PC and click <strong>Open</strong>.</li>
                    <li>Enable <strong>USB Debugging</strong> on your phone (Settings &gt; About &gt; tap Build Number 7 times).</li>
                    <li>Plug phone into PC and click the <strong>Run (▶)</strong> button in Android Studio.</li>
                  </ol>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="mt-4 pt-3 border-t border-[#DCE5F2] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-[#647DAB]">
            <ShieldCheck className="w-4 h-4 text-[#647DAB]" />
            <span>Secure export for Dhairya's Android device</span>
          </div>

          <button
            onClick={onClose}
            className="py-2 px-4 rounded-xl border border-[#DCE5F2] text-[#293B59] font-bold text-xs hover:bg-[#F2F6FC] transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
