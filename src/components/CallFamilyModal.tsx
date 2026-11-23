import React from 'react';
import { X, Heart, Phone, ShieldCheck, Volume2 } from 'lucide-react';
import { FamiliarPerson } from '../types';
import { speakText } from '../utils/speech';
import { playWaterDropSound } from '../utils/audio';
import { FEATURE_THEMES } from '../utils/featureThemes';

interface CallFamilyModalProps {
  trustedPeople: FamiliarPerson[];
  onClose: () => void;
}

export const CallFamilyModal: React.FC<CallFamilyModalProps> = ({
  trustedPeople,
  onClose,
}) => {
  const familyTheme = FEATURE_THEMES.family;

  const handleCall = (person: FamiliarPerson) => {
    if (person.phone) {
      window.location.href = `tel:${person.phone}`;
    }
  };

  const handleSpeak = (person: FamiliarPerson) => {
    playWaterDropSound();
    speakText(
      `Calling ${person.name}, your ${person.relationship}. Phone number: ${
        person.phone || 'not listed'
      }.`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#293B59]/45 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-gradient-to-b from-[#FAFCFF] via-white to-teal-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/50 rounded-3xl p-6 md:p-8 shadow-2xl border-2 border-teal-200/80 dark:border-teal-700/60 max-h-[90vh] overflow-y-auto findly-page-enter">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-teal-200/70 dark:border-teal-800/60">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner border ${familyTheme.iconBgClass}`}
            >
              <Heart className="w-6 h-6 text-teal-600 dark:text-teal-300 fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-widest uppercase border shadow-xs ${familyTheme.badgeClass}`}
                >
                  SOFT TEAL SUPPORT
                </span>
              </div>
              <h2 className="text-2xl font-black text-[#293B59] dark:text-white tracking-tight">
                CALL MY FAMILY
              </h2>
              <p className="text-xs md:text-sm text-[#647DAB] dark:text-slate-300 font-medium">
                Tap any card below to call your trusted family or doctor instantly.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-slate-800 hover:bg-teal-100 text-teal-800 dark:text-slate-200 flex items-center justify-center transition border border-teal-200 dark:border-slate-700 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Reassurance banner with animated connecting line */}
        <div className="mt-4 p-3.5 rounded-2xl bg-teal-50/85 dark:bg-teal-950/45 border border-teal-200/80 dark:border-teal-800/60 flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-300 shrink-0" />
          <p className="text-xs md:text-sm text-[#293B59] dark:text-slate-200 font-medium">
            You are safe. Your loved ones are connected and just one gentle tap away whenever you need them.
          </p>
        </div>

        {/* Contacts list */}
        <div className="mt-5 space-y-3">
          {trustedPeople.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-white/90 dark:bg-slate-800/90 border border-teal-200/70 dark:border-slate-700">
              <p className="text-[#293B59] dark:text-white font-bold">No contacts saved yet.</p>
              <p className="text-xs text-[#647DAB] dark:text-slate-300 mt-1">
                Add trusted family members in the &ldquo;People I Know&rdquo; tab or Caregiver section.
              </p>
            </div>
          ) : (
            trustedPeople.map((person) => (
              <div
                key={person.id}
                className={`group p-4 md:p-5 rounded-3xl border-2 shadow-md hover:shadow-xl transition-all duration-200 flex items-center justify-between gap-4 ${familyTheme.cardClass}`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={person.photoUrl}
                    alt={person.name}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-teal-300 dark:border-teal-600 shadow-sm shrink-0"
                  />
                  <div className="min-w-0">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider mb-1 border ${familyTheme.badgeClass}`}
                    >
                      {person.relationship}
                    </span>
                    <h3 className="text-xl font-extrabold text-[#293B59] dark:text-white truncate">
                      {person.name}
                    </h3>
                    <p className="text-xs text-teal-700 dark:text-teal-300 truncate font-medium">
                      {person.phone || 'Ready to call'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSpeak(person)}
                    className="p-3 rounded-2xl bg-white/90 dark:bg-slate-800 text-teal-700 dark:text-teal-300 hover:bg-teal-50 transition-colors border border-teal-200 dark:border-slate-700 cursor-pointer"
                    title="Read contact aloud"
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>

                  <a
                    href={person.phone ? `tel:${person.phone}` : '#'}
                    onClick={() => handleCall(person)}
                    className={`findly-ripple inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl font-black text-sm ${familyTheme.buttonClass}`}
                  >
                    <Phone className="w-5 h-5 fill-white" />
                    <span>CALL</span>
                  </a>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Emergency services reminder */}
        <div className="mt-6 pt-4 border-t border-teal-200/70 dark:border-slate-700 flex items-center justify-between text-xs text-[#647DAB] dark:text-slate-300">
          <span>Need urgent emergency help?</span>
          <a
            href="tel:911"
            className="font-black text-rose-600 dark:text-rose-400 hover:underline inline-flex items-center gap-1"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call 911 / 112</span>
          </a>
        </div>
      </div>
    </div>
  );
};
