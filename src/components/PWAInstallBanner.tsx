import React, { useState } from 'react';
import { Smartphone, Download, X, Check } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { playWaterDropSound, playTapSound } from '../utils/audio';

export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || dismissed) return null;

  if (isInstallable) {
    return (
      <div className="mx-4 sm:mx-6 my-2.5 p-3 rounded-2xl liquid-glass border border-white/95 shadow-md flex items-center justify-between gap-3 animate-in fade-in duration-300">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl liquid-glass-chrome text-white flex items-center justify-center shrink-0 shadow-xs">
            <Smartphone className="w-4 h-4 text-[#83CFFF]" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#293B59] truncate">Install Findly on Android</div>
            <div className="text-[11px] text-[#647DAB] truncate">Fast offline access &amp; full screen camera</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={async () => {
              playWaterDropSound();
              await install();
            }}
            className="py-1.5 px-3 rounded-xl liquid-glass-chrome text-white text-xs font-bold flex items-center gap-1 shadow-xs hover:shadow-md active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5 text-[#83CFFF]" />
            <span>Install</span>
          </button>
          <button
            onClick={() => {
              playTapSound();
              setDismissed(true);
            }}
            className="w-7 h-7 rounded-xl hover:bg-[#F2F6FC] text-[#647DAB] flex items-center justify-center transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (isIOS) {
    return (
      <>
        <div className="mx-4 sm:mx-6 my-2.5 p-3 rounded-2xl liquid-glass border border-white/95 shadow-md flex items-center justify-between gap-3 animate-in fade-in duration-300">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#DCE5F2] to-[#B9B5FF]/30 text-[#293B59] flex items-center justify-center shrink-0 border border-white">
              <Smartphone className="w-4 h-4 text-[#647DAB]" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#293B59] truncate">Add Findly to Home Screen</div>
              <div className="text-[11px] text-[#647DAB] truncate">Runs like a native mobile app</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                playTapSound();
                setShowIOSGuide(true);
              }}
              className="py-1.5 px-3 rounded-xl bg-white/90 hover:bg-white text-[#293B59] text-xs font-bold border border-[#DCE5F2] transition shadow-xs"
            >
              How to Install
            </button>
            <button
              onClick={() => {
                playTapSound();
                setDismissed(true);
              }}
              className="w-7 h-7 rounded-xl hover:bg-[#F2F6FC] text-[#647DAB] flex items-center justify-center transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#293B59]/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl liquid-glass-elevated bg-white/95 p-6 shadow-2xl border border-white/95">
              <h3 className="text-base font-bold text-[#293B59]">Install on iPhone / iPad</h3>
              <p className="mt-2 text-xs text-[#293B59]/80 leading-relaxed">
                1. Tap the <strong>Share</strong> button at the bottom of Safari.<br />
                2. Scroll down and select <strong>"Add to Home Screen"</strong>.<br />
                3. Tap <strong>Add</strong> in the top right corner.
              </p>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full py-2.5 rounded-xl liquid-glass-chrome text-white text-xs font-bold shadow-md"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="mx-4 sm:mx-6 my-2.5 p-3 rounded-2xl liquid-glass border border-white/95 shadow-md flex items-center justify-between gap-3 animate-in fade-in duration-300">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl liquid-glass-chrome text-white flex items-center justify-center shrink-0 shadow-xs">
          <Smartphone className="w-4 h-4 text-[#83CFFF]" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#293B59] truncate">Findly Android App (APK Ready)</div>
          <div className="text-[11px] text-[#647DAB] truncate">Install directly on any Android phone or tablet</div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <a
          href="/findlyAI.apk"
          download="findlyAI.apk"
          onClick={() => playWaterDropSound()}
          className="py-1.5 px-3 rounded-xl liquid-glass-chrome text-white text-xs font-bold flex items-center gap-1 shadow-xs hover:shadow-md active:scale-95 transition"
        >
          <Download className="w-3.5 h-3.5 text-[#83CFFF]" />
          <span>Get findlyAI.apk</span>
        </a>
        <button
          onClick={() => {
            playTapSound();
            setDismissed(true);
          }}
          className="w-7 h-7 rounded-xl hover:bg-[#F2F6FC] text-[#647DAB] flex items-center justify-center transition"
          title="Dismiss"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
