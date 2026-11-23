import React, { useState } from 'react';
import { 
  X, 
  ChevronRight, 
  ChevronLeft, 
  Volume2, 
  CheckCircle2, 
  Sparkles,
  Coffee,
  Compass,
  Smile
} from 'lucide-react';
import { GentleGuide } from '../types';
import { GENTLE_GUIDES } from './MyDayView';
import { speakText } from '../utils/speech';
import { playWaterDropSound, playSuccessChime, playTapSound } from '../utils/audio';

interface GentleGuidanceModalProps {
  initialGuideId?: string;
  onClose: () => void;
}

export const GentleGuidanceModal: React.FC<GentleGuidanceModalProps> = ({
  initialGuideId,
  onClose
}) => {
  const [selectedGuideId, setSelectedGuideId] = useState<string>(initialGuideId || 'guide-tea');
  const [stepIndex, setStepIndex] = useState<number>(0);

  const currentGuide = GENTLE_GUIDES.find(g => g.id === selectedGuideId) || GENTLE_GUIDES[0];
  const currentStep = currentGuide.steps[stepIndex];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === currentGuide.steps.length - 1;

  const handleSpeakStep = () => {
    if (!currentStep) return;
    playWaterDropSound();
    const text = `Step ${currentStep.stepNumber}. ${currentStep.title}. ${currentStep.instruction}`;
    speakText(text);
  };

  const handleSelectGuide = (id: string) => {
    playTapSound();
    setSelectedGuideId(id);
    setStepIndex(0);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#293B59]/40 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-gradient-to-b from-[#FAFCFF] via-white to-[#F2F6FC] rounded-3xl p-6 md:p-8 shadow-2xl border-2 border-white/95 max-h-[92vh] flex flex-col justify-between overflow-hidden">
        
        {/* Top Header */}
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-[#DCE5F2]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#83CFFF]" />
              <h2 className="text-xl font-black text-[#293B59]">
                Help Me With My Day
              </h2>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-2xl bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] flex items-center justify-center transition border border-[#DCE5F2]"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Guide switcher tabs */}
          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {GENTLE_GUIDES.map(guide => (
              <button
                key={guide.id}
                onClick={() => handleSelectGuide(guide.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  guide.id === selectedGuideId
                    ? 'bg-[#293B59] text-white shadow-sm ring-1 ring-[#293B59]'
                    : 'bg-white/85 text-[#293B59] hover:bg-[#F2F6FC] border border-[#DCE5F2]'
                }`}
              >
                {guide.id === 'guide-tea' && <Coffee className="w-3.5 h-3.5" />}
                {guide.id === 'guide-walk' && <Compass className="w-3.5 h-3.5" />}
                {guide.id === 'guide-relax' && <Smile className="w-3.5 h-3.5" />}
                <span>{guide.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Step Body */}
        <div className="my-6 p-6 rounded-3xl bg-white/95 border border-[#DCE5F2] shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full bg-[#DCE5F2]/60 text-[#293B59] text-xs font-black tracking-wide uppercase border border-white">
              Step {currentStep.stepNumber} of {currentGuide.steps.length}
            </span>
            <button
              onClick={handleSpeakStep}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] text-xs font-bold transition-all border border-[#DCE5F2]"
            >
              <Volume2 className="w-4 h-4 text-[#647DAB]" />
              <span>Read Step Aloud</span>
            </button>
          </div>

          <div>
            <h3 className="text-xl md:text-2xl font-black text-[#293B59] leading-snug">
              {currentStep.title}
            </h3>
            <p className="mt-3 text-base md:text-lg text-[#293B59]/90 leading-relaxed font-normal">
              {currentStep.instruction}
            </p>
          </div>

          {/* Progress dots */}
          <div className="pt-4 flex items-center justify-center gap-2">
            {currentGuide.steps.map((_, i) => (
              <button
                key={i}
                onClick={() => {
                  playTapSound();
                  setStepIndex(i);
                }}
                className={`h-2.5 rounded-full transition-all ${
                  i === stepIndex 
                    ? 'w-8 bg-[#293B59]' 
                    : i < stepIndex 
                      ? 'w-2.5 bg-[#83CFFF]' 
                      : 'w-2.5 bg-[#DCE5F2]'
                }`}
                aria-label={`Go to step ${i + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Bottom Navigation Controls */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            onClick={() => {
              playTapSound();
              setStepIndex(prev => Math.max(0, prev - 1));
            }}
            disabled={isFirstStep}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold transition-all ${
              isFirstStep
                ? 'opacity-40 cursor-not-allowed text-[#8999AE] bg-[#F2F6FC]'
                : 'bg-white hover:bg-[#F2F6FC] text-[#293B59] border border-[#DCE5F2] active:scale-95 shadow-sm'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous Step</span>
          </button>

          {isLastStep ? (
            <button
              onClick={() => {
                playSuccessChime();
                onClose();
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl liquid-glass-chrome text-white text-sm font-black shadow-lg hover:shadow-xl active:scale-95 transition-all water-shimmer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#83CFFF]" />
              <span>I'm Finished!</span>
            </button>
          ) : (
            <button
              onClick={() => {
                playTapSound();
                setStepIndex(prev => Math.min(currentGuide.steps.length - 1, prev + 1));
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl liquid-glass-chrome text-white text-sm font-black shadow-lg hover:shadow-xl active:scale-95 transition-all water-shimmer"
            >
              <span>Next Step</span>
              <ChevronRight className="w-4 h-4 text-[#83CFFF]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
