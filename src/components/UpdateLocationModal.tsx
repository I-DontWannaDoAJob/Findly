import React, { useState } from 'react';
import { MapPin, X, Check, Sparkles, Navigation } from 'lucide-react';
import { Belonging } from '../types';
import { playWaterDropSound, playSuccessChime, playTapSound } from '../utils/audio';
import confetti from 'canvas-confetti';

interface UpdateLocationModalProps {
  item: Belonging | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveLocation: (itemId: string, newLocation: string) => void;
}

const COMMON_LOCATIONS = [
  'Study table',
  'Bedside nightstand',
  'Jacket inner pocket',
  'Front hall key bowl',
  'Car dashboard',
  'Backpack front pocket',
  'Office desk drawer',
  'Living room sofa',
  'Dresser top tray',
  'Dining table',
  'Gym bag',
  'Coat rack shelf',
];

export const UpdateLocationModal: React.FC<UpdateLocationModalProps> = ({
  item,
  isOpen,
  onClose,
  onSaveLocation,
}) => {
  const [customLocation, setCustomLocation] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  if (!isOpen || !item) return null;

  const handleSelectPreset = (loc: string) => {
    playTapSound();
    setSelectedPreset(loc);
    setCustomLocation(loc);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const finalLocation = customLocation.trim() || selectedPreset || item.lastKnownLocation;
    if (!finalLocation) return;

    playSuccessChime();
    confetti({
      particleCount: 35,
      spread: 55,
      origin: { y: 0.65 },
      colors: ['#83CFFF', '#B9B5FF', '#DCE5F2'],
    });

    onSaveLocation(item.id, finalLocation);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#293B59]/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full sm:max-w-md bg-white/95 backdrop-blur-2xl rounded-t-3xl sm:rounded-3xl border border-white/95 shadow-2xl p-5 pb-8 sm:pb-6 liquid-glass-elevated">
        {/* Grab bar indicator for touch devices */}
        <div className="w-12 h-1 bg-[#293B59]/20 rounded-full mx-auto mb-3 sm:hidden" />

        <div className="flex items-center justify-between pb-3 border-b border-[#DCE5F2]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center shadow-md">
              <Navigation className="w-4 h-4 text-[#83CFFF]" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#293B59]">Update Item Spot</h3>
              <p className="text-xs text-[#647DAB] truncate max-w-[220px]">
                Where is <span className="font-bold text-[#293B59]">{item.name}</span> right now?
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] flex items-center justify-center transition border border-[#DCE5F2]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#293B59] mb-1.5">
              Current Location
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#647DAB]">
                <MapPin className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={customLocation}
                onChange={(e) => {
                  setCustomLocation(e.target.value);
                  setSelectedPreset(null);
                }}
                placeholder={item.lastKnownLocation || 'e.g. Study table'}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/90 border border-[#DCE5F2] text-[#293B59] placeholder-[#8999AE] text-sm focus:outline-none focus:ring-2 focus:ring-[#83CFFF]/40 focus:border-[#83CFFF] transition shadow-inner"
                autoFocus
              />
            </div>
            <p className="text-[11px] text-[#647DAB] mt-1">
              Previously at: <span className="font-semibold text-[#293B59]">{item.lastKnownLocation}</span>
            </p>
          </div>

          <div>
            <span className="text-[11px] font-bold tracking-wider uppercase text-[#647DAB] mb-2 block">
              Quick Tap Presets
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto no-scrollbar py-1">
              {COMMON_LOCATIONS.map((loc) => {
                const isSelected = (selectedPreset === loc) || (customLocation === loc);
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => handleSelectPreset(loc)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-[#293B59] text-white shadow-sm ring-1 ring-[#293B59]'
                        : 'bg-[#F2F6FC] text-[#293B59] hover:bg-[#DCE5F2] border border-[#DCE5F2]'
                    }`}
                  >
                    {loc}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#DCE5F2] text-[#647DAB] font-bold text-xs hover:bg-[#F2F6FC] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 rounded-xl liquid-glass-chrome text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition"
            >
              <Check className="w-4 h-4 text-[#83CFFF]" />
              <span>Update Location</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
