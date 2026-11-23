import React, { useState, useRef } from 'react';
import {
  Sparkles,
  BookOpen,
  GraduationCap,
  Camera,
  Mic,
  Brain,
  Heart,
  ShieldCheck,
  Volume2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Globe,
  Compass,
  Lightbulb,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguagePicker } from './LanguagePicker';
import { TutorialLesson } from '../i18n/translations';
import { speakText } from '../utils/speech';
import { playTapSound, playWaterDropSound } from '../utils/audio';

interface HowItWorksViewProps {
  onOpenVoiceAssistant: () => void;
  onOpenSmartFinder: (query?: string) => void;
  onOpenAddBelonging: () => void;
  onNavigateMyDay: () => void;
  onOpenCallFamily: () => void;
}

export const HowItWorksView: React.FC<HowItWorksViewProps> = ({
  onOpenVoiceAssistant,
  onOpenSmartFinder,
  onOpenAddBelonging,
  onNavigateMyDay,
  onOpenCallFamily,
}) => {
  const { t } = useLanguage();
  const [subTab, setSubTab] = useState<'how' | 'tutorial'>('how');
  const [activeLessonIndex, setActiveLessonIndex] = useState(0);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const languageSectionRef = useRef<HTMLDivElement | null>(null);

  const lessons = t.guide.lessons;
  const currentLesson = lessons[activeLessonIndex] || lessons[0];

  const getPillarIcon = (index: number) => {
    switch (index) {
      case 0:
        return <Camera className="w-5 h-5 text-[#293B59]" />;
      case 1:
        return <Mic className="w-5 h-5 text-[#293B59]" />;
      case 2:
        return <Brain className="w-5 h-5 text-[#293B59]" />;
      case 3:
        return <Heart className="w-5 h-5 text-[#293B59]" />;
      default:
        return <ShieldCheck className="w-5 h-5 text-[#293B59]" />;
    }
  };

  const handleMarkLessonDone = (id: string) => {
    playWaterDropSound();
    setCompletedLessons((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleLessonAction = (lesson: TutorialLesson) => {
    playTapSound();
    handleMarkLessonDone(lesson.id);
    switch (lesson.actionType) {
      case 'voice':
        onOpenVoiceAssistant();
        break;
      case 'smart_finder':
        onOpenSmartFinder('');
        break;
      case 'add_item':
        onOpenAddBelonging();
        break;
      case 'my_day':
        onNavigateMyDay();
        break;
      case 'call_family':
        onOpenCallFamily();
        break;
      case 'language':
        languageSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        break;
    }
  };

  const handleReadLesson = (lesson: TutorialLesson) => {
    playTapSound();
    const spoken = `${lesson.title}. ${lesson.goal}. ${lesson.steps.join('. ')}`;
    speakText(spoken);
  };

  return (
    <div className="space-y-6 pb-28 animate-in fade-in duration-300">
      {/* Hero Header */}
      <section className="relative overflow-hidden rounded-3xl liquid-glass-elevated border border-white/95 p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-72 h-72 rounded-full bg-gradient-to-br from-[#83CFFF]/30 via-[#B9B5FF]/25 to-transparent blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-[#DCE5F2] to-[#F2F6FC] border border-white shadow-xs text-[#293B59] text-[11px] font-black uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5 text-[#647DAB]" />
            <span>{t.guide.heroBadge}</span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#172439] tracking-tight">
              {t.guide.heroTitle}
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-[#475D7D] font-medium leading-relaxed max-w-2xl">
              {t.guide.heroSubtitle}
            </p>
          </div>

          {/* Sub-tab switcher: How It Works | Interactive Tutorial */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                playTapSound();
                setSubTab('how');
              }}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition cursor-pointer ${
                subTab === 'how'
                  ? 'liquid-glass-chrome text-white shadow-md'
                  : 'bg-white/85 text-[#293B59] border border-[#DCE5F2] hover:bg-white'
              }`}
            >
              <BookOpen className={`w-4 h-4 ${subTab === 'how' ? 'text-[#83CFFF]' : 'text-[#647DAB]'}`} />
              <span>{t.guide.tabHowItWorks}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playTapSound();
                setSubTab('tutorial');
              }}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition cursor-pointer ${
                subTab === 'tutorial'
                  ? 'liquid-glass-chrome text-white shadow-md'
                  : 'bg-white/85 text-[#293B59] border border-[#DCE5F2] hover:bg-white'
              }`}
            >
              <GraduationCap
                className={`w-4 h-4 ${subTab === 'tutorial' ? 'text-[#83CFFF]' : 'text-[#647DAB]'}`}
              />
              <span>{t.guide.tabTutorial}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Instant Language Selector Section */}
      <section
        ref={languageSectionRef}
        className="rounded-3xl liquid-glass border border-white/95 p-5 sm:p-6 shadow-md space-y-3.5"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center shadow-sm shrink-0">
            <Globe className="w-5 h-5 text-[#83CFFF]" />
          </div>
          <div>
            <h2 className="text-base font-black text-[#172439]">{t.common.chooseLanguage}</h2>
            <p className="text-xs text-[#475D7D] font-medium">{t.profile.languageCardSub}</p>
          </div>
        </div>

        <LanguagePicker variant="grid" />
      </section>

      {/* TAB 1: HOW IT WORKS */}
      {subTab === 'how' && (
        <section className="space-y-4 animate-in fade-in duration-200">
          <div className="px-1">
            <h2 className="text-lg sm:text-xl font-black text-[#172439]">
              {t.guide.howItWorksHeading}
            </h2>
            <p className="text-xs text-[#475D7D] font-medium mt-0.5">
              {t.guide.howItWorksSub}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {t.guide.pillars.map((pillar, idx) => (
              <div
                key={pillar.step}
                className="p-5 rounded-3xl liquid-glass border border-white/95 shadow-md flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#DCE5F2] to-[#BDEBFA]/60 border border-white flex items-center justify-center shadow-inner shrink-0">
                        {getPillarIcon(idx)}
                      </div>
                      <span className="text-[11px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-white/85 text-[#293B59] border border-[#DCE5F2]">
                        {pillar.step}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakText(`${pillar.title}. ${pillar.description}`)}
                      className="p-2 rounded-xl bg-white/85 hover:bg-white text-[#647DAB] hover:text-[#293B59] border border-[#DCE5F2] transition cursor-pointer"
                      title={t.common.readAloud}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <h3 className="text-base font-black text-[#172439]">{pillar.title}</h3>
                    <p className="text-xs font-bold text-[#647DAB] mt-0.5">{pillar.subtitle}</p>
                  </div>

                  <p className="text-xs sm:text-sm text-[#293B59]/90 leading-relaxed font-medium">
                    {pillar.description}
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-white/85 border border-[#DCE5F2] flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 text-[#647DAB] shrink-0 mt-0.5" />
                  <p className="text-xs font-semibold text-[#293B59]">{pillar.tip}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Honesty & Clarity Card */}
          <div className="p-5 rounded-3xl liquid-glass-ice border-2 border-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5 text-[#83CFFF]" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-[#172439]">
                  {t.guide.honestyTitle}
                </h3>
                <p className="text-xs sm:text-sm text-[#293B59]/85 mt-1 leading-relaxed font-medium">
                  {t.guide.honestyBody}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playTapSound();
                setSubTab('tutorial');
              }}
              className="px-4 py-2.5 rounded-2xl liquid-glass-chrome text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md shrink-0 cursor-pointer"
            >
              <span>{t.guide.tabTutorial}</span>
              <ArrowRight className="w-4 h-4 text-[#83CFFF]" />
            </button>
          </div>
        </section>
      )}

      {/* TAB 2: INTERACTIVE TUTORIAL */}
      {subTab === 'tutorial' && (
        <section className="space-y-5 animate-in fade-in duration-200">
          <div className="px-1">
            <h2 className="text-lg sm:text-xl font-black text-[#172439]">
              {t.guide.tutorialHeading}
            </h2>
            <p className="text-xs text-[#475D7D] font-medium mt-0.5">
              {t.guide.tutorialSub}
            </p>
          </div>

          {/* Lesson Pills Selector */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {lessons.map((lesson, idx) => {
              const isCurrent = idx === activeLessonIndex;
              const isDone = completedLessons.includes(lesson.id);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setActiveLessonIndex(idx);
                  }}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold whitespace-nowrap flex items-center gap-1.5 transition cursor-pointer border ${
                    isCurrent
                      ? 'liquid-glass-chrome text-white border-white shadow-md'
                      : 'bg-white/90 text-[#293B59] border-[#DCE5F2] hover:bg-white'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 ${isCurrent ? 'text-[#83CFFF]' : 'text-[#647DAB]'}`}
                    />
                  ) : (
                    <span className="opacity-75">{idx + 1}.</span>
                  )}
                  <span>{lesson.title}</span>
                </button>
              );
            })}
          </div>

          {/* Active Tutorial Card */}
          <div className="p-6 rounded-3xl liquid-glass-elevated border-2 border-white/95 shadow-xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE5F2] pb-4">
              <div>
                <span className="text-[11px] font-black uppercase tracking-widest text-[#647DAB] block">
                  {t.common.stepOf} {activeLessonIndex + 1} / {lessons.length}
                </span>
                <h3 className="text-xl font-black text-[#172439] mt-0.5">
                  {currentLesson.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#475D7D] font-semibold mt-1">
                  {currentLesson.goal}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleReadLesson(currentLesson)}
                className="px-3.5 py-2 rounded-2xl bg-white/95 hover:bg-white text-[#293B59] border border-[#DCE5F2] text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-[#647DAB]" />
                <span>{t.common.readAloud}</span>
              </button>
            </div>

            {/* Numbered calm steps */}
            <div className="space-y-2.5">
              {currentLesson.steps.map((stepText, sIdx) => (
                <div
                  key={sIdx}
                  className="p-3.5 rounded-2xl bg-white/90 border border-[#DCE5F2] flex items-start gap-3 shadow-xs"
                >
                  <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#DCE5F2] to-[#BDEBFA]/60 text-[#293B59] font-black text-xs flex items-center justify-center shrink-0 border border-white">
                    {sIdx + 1}
                  </div>
                  <p className="text-sm font-semibold text-[#172439] leading-relaxed pt-0.5">
                    {stepText}
                  </p>
                </div>
              ))}
            </div>

            {/* Live Action & Stepper Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleLessonAction(currentLesson)}
                className="px-5 py-3 rounded-2xl liquid-glass-chrome text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-95 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#83CFFF]" />
                <span>{currentLesson.actionLabel}</span>
                <ArrowRight className="w-4 h-4 text-[#83CFFF]" />
              </button>

              <div className="flex items-center justify-between sm:justify-end gap-2">
                <button
                  type="button"
                  disabled={activeLessonIndex === 0}
                  onClick={() => {
                    playTapSound();
                    setActiveLessonIndex((prev) => Math.max(0, prev - 1));
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-white/90 disabled:opacity-40 text-[#293B59] border border-[#DCE5F2] text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{t.common.previous}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    handleMarkLessonDone(currentLesson.id);
                    if (activeLessonIndex < lessons.length - 1) {
                      setActiveLessonIndex((prev) => prev + 1);
                    }
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-[#293B59] text-white text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  <span>
                    {activeLessonIndex === lessons.length - 1
                      ? t.common.completed
                      : t.common.next}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#83CFFF]" />
                </button>
              </div>
            </div>
          </div>

          {/* Try Sample Phrases */}
          <div className="p-5 rounded-3xl liquid-glass border border-white/95 space-y-3 shadow-sm">
            <h4 className="text-sm font-black text-[#172439] flex items-center gap-2">
              <Mic className="w-4 h-4 text-[#647DAB]" />
              <span>{t.guide.trySampleTitle}</span>
            </h4>
            <div className="flex flex-wrap gap-2">
              {t.guide.samplePhrases.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => {
                    playWaterDropSound();
                    onOpenSmartFinder(phrase);
                  }}
                  className="px-3.5 py-2 rounded-2xl bg-white/90 hover:bg-white text-[#293B59] text-xs font-bold border border-[#DCE5F2] shadow-xs transition cursor-pointer"
                >
                  "{phrase}"
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
