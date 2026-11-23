import React, { useState, useEffect } from 'react';
import { 
  Sun, 
  CheckCircle2, 
  Circle, 
  Heart, 
  Sparkles, 
  Plus, 
  Volume2, 
  Clock, 
  Calendar, 
  Coffee, 
  Droplets, 
  Pill, 
  Smile, 
  Users,
  Compass,
  ArrowRight,
  Bell
} from 'lucide-react';
import { DailyReminder, FamilyMessage, GentleGuide } from '../types';
import { speakText } from '../utils/speech';
import { playWaterDropSound, playTapSound } from '../utils/audio';
import { SmartEmptyState } from './SmartEmptyState';

interface MyDayViewProps {
  reminders: DailyReminder[];
  familyMessages: FamilyMessage[];
  onToggleReminder: (id: string) => void;
  onAddReminderClick: () => void;
  onOpenGentleGuide: (guideId?: string) => void;
  onOpenCallFamily: () => void;
  onHeartMessage: (id: string) => void;
  onOpenMedications?: () => void;
  userName?: string;
}

export const GENTLE_GUIDES: GentleGuide[] = [
  {
    id: 'guide-tea',
    title: 'Making a Warm Cup of Tea',
    description: 'A comforting, step-by-step guide to make your favourite cup of tea safely.',
    iconName: 'Coffee',
    steps: [
      {
        stepNumber: 1,
        title: 'Fill the Kettle with Fresh Water',
        instruction: 'Walk to the kitchen sink. Fill the kettle half full with cold tap water and place it on its base.',
      },
      {
        stepNumber: 2,
        title: 'Switch on the Kettle',
        instruction: 'Press the little switch down until the gentle click or amber light comes on. Wait for it to boil and click off on its own.',
      },
      {
        stepNumber: 3,
        title: 'Choose Your Favourite Mug & Teabag',
        instruction: 'Open the cupboard near the kettle. Pick your favourite mug and drop in one teabag.',
      },
      {
        stepNumber: 4,
        title: 'Carefully Pour the Hot Water',
        instruction: 'Hold the kettle handle firmly. Slowly pour the hot water into your mug. Let it steep for two peaceful minutes.',
      },
      {
        stepNumber: 5,
        title: 'Add a Splash of Milk and Enjoy',
        instruction: 'Remove the teabag with a spoon. Add a little milk and a spoon of sugar if you like. Sit down in your favourite chair and take gentle sips.',
      }
    ]
  },
  {
    id: 'guide-walk',
    title: 'Going for a Fresh Air Walk',
    description: 'Steps to get ready comfortably for a pleasant stroll around the garden or street.',
    iconName: 'Compass',
    steps: [
      {
        stepNumber: 1,
        title: 'Check Your Footwear',
        instruction: 'Put on comfortable, non-slip walking shoes or trainers. Tie the laces securely so you feel steady.',
      },
      {
        stepNumber: 2,
        title: 'Pick Up Your House Keys and Phone',
        instruction: 'Check your pocket or handbag for your house keys and your mobile phone with Findly ready.',
      },
      {
        stepNumber: 3,
        title: 'Wear a Light Jacket or Hat',
        instruction: 'Look out the window. If it is sunny, take your sun hat; if breezy, grab a comfortable light cardigan or coat.',
      },
      {
        stepNumber: 4,
        title: 'Lock the Door and Enjoy the Fresh Air',
        instruction: 'Step outside, lock the front door gently, take a deep breath of fresh air, and enjoy your peaceful stroll.',
      }
    ]
  },
  {
    id: 'guide-relax',
    title: 'Relaxing Afternoon Breathing',
    description: 'A soothing moment to sit back, unwind, and feel completely comfortable.',
    iconName: 'Smile',
    steps: [
      {
        stepNumber: 1,
        title: 'Sit in Your Softest Armchair',
        instruction: 'Rest your back gently against the cushion and place your feet flat on the floor or on a footstool.',
      },
      {
        stepNumber: 2,
        title: 'Breathe In Deeply',
        instruction: 'Close your eyes. Breathe in slowly through your nose for 4 gentle counts... 1, 2, 3, 4.',
      },
      {
        stepNumber: 3,
        title: 'Breathe Out and Relax Your Shoulders',
        instruction: 'Let the breath out softly like a warm sigh. Feel your shoulders drop and your chest soften.',
      },
      {
        stepNumber: 4,
        title: 'Remember You Are Safe and Loved',
        instruction: 'Take another slow breath. You are in your lovely home, cared for, and everything is well.',
      }
    ]
  }
];

export const MyDayView: React.FC<MyDayViewProps> = ({
  reminders,
  familyMessages,
  onToggleReminder,
  onAddReminderClick,
  onOpenGentleGuide,
  onOpenCallFamily,
  onHeartMessage,
  onOpenMedications,
  userName = 'Dhairya'
}) => {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDateStr, setCurrentDateStr] = useState<string>('');
  const [greeting, setGreeting] = useState<string>('Good morning');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setCurrentDateStr(now.toLocaleDateString(undefined, { 
        weekday: 'long', 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      }));

      const hour = now.getHours();
      if (hour < 12) setGreeting('Good morning');
      else if (hour < 17) setGreeting('Good afternoon');
      else setGreeting('Good evening');
    };

    updateTime();
    const timer = setInterval(updateTime, 10000);
    return () => clearInterval(timer);
  }, []);

  const completedCount = reminders.filter(r => r.completed).length;

  const handleReadDayAloud = () => {
    playWaterDropSound();
    const spoken = `${greeting}, ${userName}. Today is ${currentDateStr}, and the current time is ${currentTime}. You have ${reminders.length} gentle reminders today, and ${completedCount} are completed.`;
    speakText(spoken);
  };

  const getReminderIcon = (category: string) => {
    switch (category) {
      case 'meal': return <Coffee className="w-4 h-4 text-amber-600 dark:text-amber-300" />;
      case 'water': return <Droplets className="w-4 h-4 text-amber-600 dark:text-amber-300" />;
      case 'medication': return <Pill className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />;
      case 'family': return <Users className="w-4 h-4 text-teal-600 dark:text-teal-300" />;
      default: return <Clock className="w-4 h-4 text-amber-600 dark:text-amber-300" />;
    }
  };

  const getReminderCountdown = (timeStr: string, completed: boolean) => {
    if (completed) return { label: 'Completed', state: 'completed' as const };
    const [hStr, mStr] = timeStr.split(':');
    const h = parseInt(hStr || '0', 10);
    const m = parseInt(mStr || '0', 10);
    const now = new Date();
    const diffMins = h * 60 + m - (now.getHours() * 60 + now.getMinutes());
    if (diffMins > 15) {
      const hrs = Math.floor(diffMins / 60);
      const mins = diffMins % 60;
      return {
        label: hrs > 0 ? `In ${hrs}h ${mins}m` : `In ${mins}m`,
        state: 'upcoming' as const,
      };
    }
    if (diffMins >= -15) {
      return { label: 'Due around now', state: 'due' as const };
    }
    return { label: 'Earlier today', state: 'missed' as const };
  };

  return (
    <div className="space-y-6 pb-28 animate-in fade-in duration-300">
      {/* Top Banner — Warm Amber Day & Routine Theme */}
      <section className="relative overflow-hidden rounded-3xl p-6 md:p-8 bg-gradient-to-br from-white/95 via-amber-50/75 to-orange-50/45 dark:from-slate-900/95 dark:via-amber-950/40 dark:to-slate-900/95 border border-amber-200/80 dark:border-amber-700/50 shadow-xl backdrop-blur-md">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-amber-300/20 to-orange-200/20 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 text-amber-800 dark:text-amber-200 text-xs font-extrabold uppercase tracking-wider mb-1.5">
              <Sun className="w-4 h-4 text-amber-500" />
              <span>Today&apos;s Routine &amp; Warm Reminders</span>
            </div>

            <h1 className="text-2xl md:text-3xl font-black text-[#172439] dark:text-white tracking-tight">
              {greeting}, {userName}!
            </h1>
            <p className="text-[#475D7D] dark:text-slate-300 font-medium text-sm md:text-base mt-1 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400 inline" />
              <span>{currentDateStr || 'Today'}</span>
              <span className="text-[#AABBD1]">·</span>
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 inline" />
              <span className="font-bold text-[#172439] dark:text-white tabular-nums">{currentTime}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center">
            <button
              onClick={handleReadDayAloud}
              className="findly-ripple inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/95 dark:bg-slate-800 hover:bg-white text-[#293B59] dark:text-slate-100 font-bold text-xs shadow-sm border border-amber-200 dark:border-amber-700/50"
              title="Listen to today's summary aloud"
            >
              <Volume2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Read Aloud</span>
            </button>
            <button
              onClick={() => {
                playWaterDropSound();
                onOpenCallFamily();
              }}
              className="findly-ripple inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-bold text-xs shadow-md hover:shadow-lg water-shimmer"
            >
              <Heart className="w-4 h-4 text-teal-100 fill-teal-100" />
              <span>Call Family</span>
            </button>
          </div>
        </div>

        {/* Reassurance strip */}
        <div className="mt-5 pt-4 border-t border-amber-200/70 dark:border-amber-800/40 flex flex-wrap items-center justify-between gap-3 text-xs md:text-sm text-[#475D7D] dark:text-slate-300">
          <span className="font-medium">
            Take things slow and one peaceful step at a time. Everything you need is right here.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenMedications && (
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  onOpenMedications();
                }}
                className="findly-ripple inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <Pill className="w-3.5 h-3.5 text-emerald-100" />
                <span>Medication Reminders</span>
              </button>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800 dark:text-amber-200 tabular-nums">
              <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>{completedCount} of {reminders.length} steps done today</span>
            </span>
          </div>
        </div>
      </section>

      {/* Gentle Guidance Section: "Help Me With My Day" */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-widest uppercase bg-gradient-to-r from-[#DCE5F2] to-[#B9B5FF]/30 text-[#293B59] border border-white/80 shadow-xs">
                DAILY ASSIST
              </span>
            </div>
            <h2 className="text-lg md:text-xl font-black text-[#293B59] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#83CFFF]" />
              <span>Help Me With My Day</span>
            </h2>
            <p className="text-xs md:text-sm text-[#647DAB]">
              Clear, step-by-step guides for everyday things whenever you want a reminder.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {GENTLE_GUIDES.map((guide) => (
            <button
              key={guide.id}
              onClick={() => {
                playWaterDropSound();
                onOpenGentleGuide(guide.id);
              }}
              className="text-left group relative p-4 rounded-3xl bg-white/85 hover:bg-white border border-[#DCE5F2] shadow-sm hover:shadow-md transition-all active:scale-[0.98] backdrop-blur-sm"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#DCE5F2] to-[#B9B5FF]/30 border border-white flex items-center justify-center text-[#293B59] mb-3 group-hover:scale-105 transition-transform shadow-xs">
                {guide.id === 'guide-tea' && <Coffee className="w-5 h-5 text-[#647DAB]" />}
                {guide.id === 'guide-walk' && <Compass className="w-5 h-5 text-[#647DAB]" />}
                {guide.id === 'guide-relax' && <Smile className="w-5 h-5 text-[#647DAB]" />}
              </div>
              <h3 className="font-extrabold text-[#293B59] text-sm group-hover:text-[#647DAB] transition-colors">
                {guide.title}
              </h3>
              <p className="text-xs text-[#647DAB] mt-1 line-clamp-2 leading-relaxed">
                {guide.description}
              </p>
              <div className="mt-3 flex items-center gap-1 text-xs font-bold text-[#647DAB] group-hover:text-[#293B59]">
                <span>Open step-by-step guide</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Daily Reminders Checklist — Warm Amber Theme */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg md:text-xl font-black text-[#172439] dark:text-white flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-600 dark:text-amber-400 findly-bell-ring" />
              <span>Daily Reminders</span>
            </h2>
            <p className="text-xs md:text-sm text-[#475D7D] dark:text-slate-300">
              Gentle prompts for meals, hydration, appointments, and resting.
            </p>
          </div>
          <button
            onClick={() => {
              playTapSound();
              onAddReminderClick();
            }}
            className="findly-ripple inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-black shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Reminder</span>
          </button>
        </div>

        {reminders.length === 0 ? (
          <SmartEmptyState
            theme="reminders"
            title="No Daily Reminders Scheduled Yet"
            description="Add gentle reminders for meals, hydration, walks, or appointments so your day flows calmly."
            actionLabel="Add Reminder"
            onAction={onAddReminderClick}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {reminders.map((reminder) => {
              const countdown = getReminderCountdown(reminder.time, reminder.completed);
              return (
                <div
                  key={reminder.id}
                  className={`flex items-start gap-3.5 p-4 rounded-3xl transition-all border ${
                    reminder.completed
                      ? 'bg-amber-50/40 dark:bg-slate-800/50 border-amber-200/50 dark:border-slate-700 opacity-80'
                      : countdown.state === 'due'
                      ? 'bg-gradient-to-br from-amber-50/95 to-orange-50/80 dark:from-amber-950/60 dark:to-orange-950/40 border-amber-300 dark:border-amber-600 shadow-md'
                      : 'bg-gradient-to-br from-white/95 to-amber-50/50 dark:from-slate-900/95 dark:to-amber-950/25 border-amber-200/80 dark:border-amber-700/50 shadow-sm'
                  }`}
                >
                  <button
                    onClick={() => {
                      playTapSound();
                      onToggleReminder(reminder.id);
                    }}
                    aria-label={reminder.completed ? 'Mark not done' : 'Mark done'}
                    className="mt-0.5 text-amber-600 hover:text-amber-700 p-1 rounded-xl hover:bg-amber-50 cursor-pointer"
                  >
                    {reminder.completed ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="w-6 h-6 text-amber-400" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
                      <span className="inline-flex items-center gap-1.5 text-amber-800 dark:text-amber-200">
                        {getReminderIcon(reminder.category)}
                        <span>{reminder.time}</span>
                        <span aria-hidden="true">·</span>
                        <span>{countdown.label}</span>
                      </span>
                      {reminder.enteredBy === 'caregiver' && (
                        <span className="text-[11px] font-bold text-[#647DAB] dark:text-slate-300">
                          Set by family
                        </span>
                      )}
                    </div>

                    <h3 className={`mt-1 font-bold text-base text-[#172439] dark:text-white ${reminder.completed ? 'line-through text-[#8999AE]' : ''}`}>
                      {reminder.title}
                    </h3>

                    {reminder.notes && (
                      <p className="text-xs text-[#475D7D] dark:text-slate-300 mt-0.5">
                        {reminder.notes}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      playWaterDropSound();
                      speakText(`${reminder.title}. Scheduled for ${reminder.time}. ${reminder.notes || ''}`);
                    }}
                    className="p-2 rounded-xl text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Read reminder aloud"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Messages from Family */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg md:text-xl font-black text-[#293B59] flex items-center gap-2">
              <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
              <span>Notes & Messages from Family</span>
            </h2>
            <p className="text-xs md:text-sm text-[#647DAB]">
              Loving notes sent by your loved ones to brighten your day.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {familyMessages.map((msg) => (
            <div
              key={msg.id}
              className="p-5 rounded-3xl bg-gradient-to-br from-white/95 to-[#F2F6FC] border border-[#DCE5F2] shadow-sm relative overflow-hidden"
            >
              <div className="flex items-start gap-3">
                <img
                  src={msg.senderPhotoUrl}
                  alt={msg.senderName}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-white shadow-sm shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <div>
                      <h4 className="font-extrabold text-[#293B59] text-sm">{msg.senderName}</h4>
                      <p className="text-xs text-[#647DAB]">{msg.senderRelationship}</p>
                    </div>
                    <span className="text-[10px] text-[#8999AE] font-medium">
                      {new Date(msg.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-[#293B59] leading-relaxed font-medium bg-white/90 p-3 rounded-2xl border border-[#DCE5F2]/80">
                    "{msg.message}"
                  </p>

                  <div className="mt-3 flex items-center justify-between">
                    <button
                      onClick={() => {
                        playWaterDropSound();
                        speakText(`A message from ${msg.senderName}, your ${msg.senderRelationship}: ${msg.message}`);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs text-[#647DAB] hover:text-[#293B59] font-bold"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#647DAB]" />
                      <span>Listen</span>
                    </button>

                    <button
                      onClick={() => {
                        playWaterDropSound();
                        onHeartMessage(msg.id);
                      }}
                      className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full transition-all border ${
                        msg.isHearted 
                          ? 'bg-rose-50 text-rose-600 border-rose-200 font-bold' 
                          : 'bg-white/80 hover:bg-rose-50 text-[#647DAB] hover:text-rose-600 border-[#DCE5F2]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${msg.isHearted ? 'fill-rose-500 text-rose-500' : ''}`} />
                      <span>{msg.isHearted ? 'Loved' : 'Send Love'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
