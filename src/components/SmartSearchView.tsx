import React, { useMemo, useState } from 'react';
import {
  Search,
  Package,
  BookOpen,
  MapPin,
  Calendar,
  ArrowRight,
  X,
  Sparkles,
  Users,
  Compass,
  Phone,
  Volume2,
  Bell,
  Pill,
  Clock,
  Wand2,
} from 'lucide-react';
import {
  Belonging,
  Memory,
  FamiliarPerson,
  FamiliarPlace,
  DailyReminder,
  MedicationDoseItem,
  NavTab,
} from '../types';
import { playWaterDropSound, playTapSound } from '../utils/audio';
import { speakText } from '../utils/speech';
import { FEATURE_THEMES } from '../utils/featureThemes';
import { SmartEmptyState } from './SmartEmptyState';
import { formatTime12h } from '../services/medicationStorage';
import { requestSemanticSmartSearch } from '../services/aiFinder';
import { localSemanticSearch } from '../services/aiAutomationService';

interface SmartSearchViewProps {
  belongings: Belonging[];
  memories: Memory[];
  people?: FamiliarPerson[];
  places?: FamiliarPlace[];
  reminders?: DailyReminder[];
  medicationDoses?: MedicationDoseItem[];
  onOpenBelonging: (item: Belonging) => void;
  onOpenMemory: (memory: Memory) => void;
  onNavigateTab?: (tab: NavTab) => void;
  onClose: () => void;
}

export const SmartSearchView: React.FC<SmartSearchViewProps> = ({
  belongings,
  memories,
  people = [],
  places = [],
  reminders = [],
  medicationDoses = [],
  onOpenBelonging,
  onOpenMemory,
  onNavigateTab,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<
    'all' | 'belongings' | 'memories' | 'people' | 'places' | 'reminders' | 'medications'
  >('all');
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiMatchedReasons, setAiMatchedReasons] = useState<Map<string, string>>(new Map());
  const [aiSummaryNote, setAiSummaryNote] = useState<string | null>(null);
  const [aiAltQueries, setAiAltQueries] = useState<string[]>([]);

  const finderTheme = FEATURE_THEMES.smartFinder;
  const medTheme = FEATURE_THEMES.medication;
  const remTheme = FEATURE_THEMES.reminders;

  const q = query.toLowerCase().trim();

  const localSemantic = useMemo(
    () => localSemanticSearch(q, memories, belongings),
    [q, memories, belongings]
  );

  const matchedBelongings = belongings.filter((b) => {
    if (!q) return false;
    return (
      b.name.toLowerCase().includes(q) ||
      b.lastKnownLocation.toLowerCase().includes(q) ||
      b.category.toLowerCase().includes(q) ||
      b.description.toLowerCase().includes(q) ||
      b.tags.some((t) => t.toLowerCase().includes(q)) ||
      localSemantic.belongingMatches.has(b.id) ||
      aiMatchedReasons.has(b.id)
    );
  });

  const matchedMemories = memories.filter((m) => {
    if (!q) return false;
    return (
      m.title.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q) ||
      (m.category && m.category.toLowerCase().includes(q)) ||
      (m.locationName && m.locationName.toLowerCase().includes(q)) ||
      (m.mood && m.mood.toLowerCase().includes(q)) ||
      m.tags.some((t) => t.toLowerCase().includes(q)) ||
      localSemantic.memoryMatches.has(m.id) ||
      aiMatchedReasons.has(m.id)
    );
  });

  const matchedPeople = people.filter((p) => {
    if (!q) return false;
    return (
      p.name.toLowerCase().includes(q) ||
      p.relationship.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  });

  const matchedPlaces = places.filter((pl) => {
    if (!q) return false;
    return (
      pl.name.toLowerCase().includes(q) ||
      pl.description.toLowerCase().includes(q) ||
      (pl.directions && pl.directions.toLowerCase().includes(q))
    );
  });

  const matchedReminders = reminders.filter((r) => {
    if (!q) return false;
    return (
      r.title.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q) ||
      (r.notes && r.notes.toLowerCase().includes(q))
    );
  });

  const matchedMeds = medicationDoses.filter((d) => {
    if (!q) return false;
    return (
      d.schedule.name.toLowerCase().includes(q) ||
      (d.schedule.instructions && d.schedule.instructions.toLowerCase().includes(q)) ||
      d.scheduledTime.includes(q)
    );
  });

  const totalResults =
    (typeFilter === 'all' || typeFilter === 'belongings' ? matchedBelongings.length : 0) +
    (typeFilter === 'all' || typeFilter === 'memories' ? matchedMemories.length : 0) +
    (typeFilter === 'all' || typeFilter === 'people' ? matchedPeople.length : 0) +
    (typeFilter === 'all' || typeFilter === 'places' ? matchedPlaces.length : 0) +
    (typeFilter === 'all' || typeFilter === 'reminders' ? matchedReminders.length : 0) +
    (typeFilter === 'all' || typeFilter === 'medications' ? matchedMeds.length : 0);

  const handleRunSmartAiSearch = async () => {
    if (!q || isAiSearching) return;
    playTapSound();
    setIsAiSearching(true);
    setAiSummaryNote(null);
    try {
      const res = await requestSemanticSmartSearch({
        query: query.trim(),
        memories,
        belongings,
      });
      const reasonMap = new Map<string, string>();
      for (const m of res.matchedIds) {
        reasonMap.set(m.id, `${m.relevance} relevance · ${m.reason}`);
      }
      setAiMatchedReasons(reasonMap);
      setAiSummaryNote(res.summaryNote);
      setAiAltQueries(res.alternativeQueries || []);
      playWaterDropSound();
    } catch (err: any) {
      setAiSummaryNote(
        err?.message || 'Using instant offline smart search over your local memories and items.'
      );
      setAiAltQueries(['keys', 'glasses', 'recent', 'family']);
    } finally {
      setIsAiSearching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#FAFCFF]/95 dark:bg-slate-950/95 backdrop-blur-2xl animate-in fade-in duration-200 overflow-y-auto">
      {/* Top Global Search Header */}
      <div className="sticky top-0 z-20 px-4 sm:px-6 py-4 liquid-glass-nav border-b border-sky-200/80 dark:border-slate-700 shadow-xs">
        <div className="max-w-3xl mx-auto flex items-center gap-2 sm:gap-3">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-sky-600 dark:text-sky-300">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setAiMatchedReasons(new Map());
                setAiSummaryNote(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleRunSmartAiSearch();
                }
              }}
              placeholder="Ask in natural words e.g. 'where did I keep my jacket keys?' or 'last month'..."
              className="w-full pl-11 pr-14 py-3 rounded-2xl bg-white/95 dark:bg-slate-900 border border-sky-200 dark:border-slate-700 text-[#293B59] dark:text-white placeholder-[#8999AE] text-sm focus:outline-none focus:ring-2 focus:ring-sky-400/40 focus:border-sky-400 transition shadow-sm"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setAiMatchedReasons(new Map());
                  setAiSummaryNote(null);
                }}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs font-semibold text-sky-600 dark:text-sky-300 hover:text-[#293B59] dark:hover:text-white cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={!q || isAiSearching}
            onClick={handleRunSmartAiSearch}
            className="h-11 px-3 sm:px-4 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 text-white text-xs font-black flex items-center gap-1.5 shadow-sm disabled:opacity-50 shrink-0 cursor-pointer"
            title="Run Natural Language AI Search"
          >
            <Wand2 className="w-4 h-4" />
            <span className="hidden sm:inline">{isAiSearching ? 'Thinking...' : 'AI Match'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-slate-800 hover:bg-sky-100 text-sky-800 dark:text-slate-200 flex items-center justify-center transition border border-sky-200 dark:border-slate-700 shadow-xs shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="max-w-3xl mx-auto mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All Results', icon: Sparkles },
            { id: 'belongings', label: `Items (${matchedBelongings.length})`, icon: Package },
            { id: 'medications', label: `Meds (${matchedMeds.length})`, icon: Pill },
            { id: 'reminders', label: `Reminders (${matchedReminders.length})`, icon: Bell },
            { id: 'people', label: `People (${matchedPeople.length})`, icon: Users },
            { id: 'places', label: `Places (${matchedPlaces.length})`, icon: Compass },
            { id: 'memories', label: `Memories (${matchedMemories.length})`, icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playTapSound();
                  setTypeFilter(tab.id as typeof typeFilter);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? finderTheme.buttonClass
                    : 'bg-white/85 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-slate-700 border border-sky-200/70 dark:border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Body */}
      <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-6 flex-1 space-y-5">
        {aiSummaryNote && query && (
          <div className="p-3.5 rounded-2xl bg-sky-50/90 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-xs text-sky-950 dark:text-sky-100 font-semibold flex flex-wrap items-center justify-between gap-2">
            <span>{aiSummaryNote}</span>
            {aiAltQueries.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {aiAltQueries.map((alt) => (
                  <button
                    key={alt}
                    type="button"
                    onClick={() => setQuery(alt)}
                    className="px-2.5 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-sky-200 dark:border-slate-700 text-[11px] font-bold cursor-pointer"
                  >
                    Try: {alt}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {!query ? (
          <div className="text-center py-12 max-w-md mx-auto findly-page-enter">
            <div
              className={`w-14 h-14 rounded-3xl mx-auto flex items-center justify-center mb-4 shadow-lg ${finderTheme.buttonClass}`}
            >
              <Sparkles className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-black text-[#293B59] dark:text-white">
              Natural Language Smart Search
            </h3>
            <p className="text-xs text-[#647DAB] dark:text-slate-300 mt-1 leading-relaxed">
              Type a keyword or ask in plain words like &ldquo;jacket pocket wallet&rdquo; or &ldquo;saved last month&rdquo; across every item, memory, medication, and reminder.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {['Keys', 'Glasses', 'Saved this week', 'Jacket wallet', 'Breakfast', 'Rahul'].map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuery(preset)}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold border cursor-pointer transition shadow-xs ${finderTheme.badgeClass}`}
                  >
                    &ldquo;{preset}&rdquo;
                  </button>
                )
              )}
            </div>
          </div>
        ) : totalResults === 0 ? (
          <div className="space-y-4">
            <SmartEmptyState
              theme="smartFinder"
              title={`No matches found for "${query}"`}
              description="Try shorter keywords, press AI Match for semantic clues, or pick a suggested topic below."
              actionLabel="Clear Search"
              onAction={() => setQuery('')}
            />
            <div className="flex flex-wrap justify-center gap-2">
              {['keys', 'wallet', 'sunset', 'family'].map((tip) => (
                <button
                  key={tip}
                  type="button"
                  onClick={() => setQuery(tip)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700 text-xs font-bold text-[#293B59] dark:text-slate-200 cursor-pointer"
                >
                  Search &ldquo;{tip}&rdquo;
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Medication Matches */}
            {(typeFilter === 'all' || typeFilter === 'medications') &&
              matchedMeds.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
                    <Pill className="w-4 h-4" />
                    <span>Medication Reminders ({matchedMeds.length})</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {matchedMeds.map((dose) => (
                      <div
                        key={dose.id}
                        onClick={() => {
                          playWaterDropSound();
                          onNavigateTab?.('medications');
                          onClose();
                        }}
                        className={`p-3.5 rounded-2xl border shadow-sm hover:shadow-md transition cursor-pointer flex items-center justify-between gap-3 ${medTheme.cardClass}`}
                      >
                        <div className="min-w-0">
                          <h4 className="text-sm font-extrabold text-[#172439] dark:text-white truncate">
                            {dose.schedule.name}
                          </h4>
                          <p className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" />
                            <span>{formatTime12h(dose.scheduledTime)} • {dose.status}</span>
                          </p>
                          {dose.schedule.instructions && (
                            <p className="text-[11px] text-[#475D7D] dark:text-slate-300 truncate mt-0.5">
                              {dose.schedule.instructions}
                            </p>
                          )}
                        </div>
                        <ArrowRight className="w-4 h-4 text-emerald-600 shrink-0" />
                      </div>
                    ))}
                  </div>
                </section>
              )}

            {/* Daily Reminders Matches */}
            {(typeFilter === 'all' || typeFilter === 'reminders') &&
              matchedReminders.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider">
                    <Bell className="w-4 h-4" />
                    <span>Daily Reminders ({matchedReminders.length})</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {matchedReminders.map((rem) => (
                      <div
                        key={rem.id}
                        onClick={() => {
                          playWaterDropSound();
                          onNavigateTab?.('myday');
                          onClose();
                        }}
                        className={`p-3.5 rounded-2xl border shadow-sm hover:shadow-md transition cursor-pointer flex items-center justify-between gap-3 ${remTheme.cardClass}`}
                      >
                        <div className="min-w-0">
                          <h4 className="text-sm font-extrabold text-[#172439] dark:text-white truncate">
                            {rem.title}
                          </h4>
                          <p className="text-xs text-amber-700 dark:text-amber-300 font-semibold mt-0.5">
                            {rem.time} • {rem.completed ? 'Completed' : 'Upcoming'}
                          </p>
                          {rem.notes && (
                            <p className="text-[11px] text-[#475D7D] dark:text-slate-300 truncate">
                              {rem.notes}
                            </p>
                          )}
                        </div>
                        <ArrowRight className="w-4 h-4 text-amber-600 shrink-0" />
                      </div>
                    ))}
                  </div>
                </section>
              )}

            {/* Belongings Matches */}
            {(typeFilter === 'all' || typeFilter === 'belongings') &&
              matchedBelongings.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#293B59] dark:text-slate-200 uppercase tracking-wider">
                    <Package className="w-4 h-4 text-[#647DAB] dark:text-sky-300" />
                    <span>Matching Belongings ({matchedBelongings.length})</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {matchedBelongings.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => {
                          playWaterDropSound();
                          onOpenBelonging(item);
                          onClose();
                        }}
                        className="p-3.5 rounded-2xl liquid-glass border border-white/90 dark:border-slate-700 shadow-sm hover:shadow-md transition cursor-pointer flex items-center gap-3.5 group"
                      >
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#DCE5F2]/40 border border-white shrink-0">
                          <img
                            src={item.photoUrl}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-extrabold text-[#293B59] dark:text-white truncate group-hover:text-sky-600 transition">
                            {item.name}
                          </h4>
                          <div className="flex items-center gap-1 text-xs text-[#647DAB] dark:text-sky-300 mt-0.5 truncate">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="font-semibold text-[#293B59] dark:text-slate-200">
                              {item.lastKnownLocation}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#F2F6FC] dark:bg-slate-800 text-[#647DAB] dark:text-sky-300 border border-[#DCE5F2] dark:border-slate-700">
                              {item.category}
                            </span>
                            {(aiMatchedReasons.get(item.id) ||
                              localSemantic.belongingMatches.get(item.id)) && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800 truncate max-w-[200px]">
                                {aiMatchedReasons.get(item.id) ||
                                  localSemantic.belongingMatches.get(item.id)}
                              </span>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#8999AE] group-hover:translate-x-1 transition-transform shrink-0" />
                      </div>
                    ))}
                  </div>
                </section>
              )}

            {/* People Matches */}
            {(typeFilter === 'all' || typeFilter === 'people') &&
              matchedPeople.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-300 uppercase tracking-wider">
                    <Users className="w-4 h-4" />
                    <span>Matching People ({matchedPeople.length})</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {matchedPeople.map((person) => (
                      <div
                        key={person.id}
                        className="p-3.5 rounded-2xl liquid-glass border border-teal-200/80 dark:border-slate-700 shadow-sm flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={person.photoUrl}
                            alt={person.name}
                            className="w-12 h-12 rounded-xl object-cover border border-teal-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase font-bold text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-full border border-teal-200">
                              {person.relationship}
                            </span>
                            <h4 className="text-sm font-extrabold text-[#293B59] dark:text-white truncate mt-0.5">
                              {person.name}
                            </h4>
                            <p className="text-xs text-[#647DAB] dark:text-slate-300 truncate">
                              {person.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              playWaterDropSound();
                              speakText(
                                `${person.name} is your ${person.relationship}. ${person.description}`
                              );
                            }}
                            className="p-2 rounded-xl text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-slate-800 cursor-pointer"
                            title="Read aloud"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          {person.phone && (
                            <a
                              href={`tel:${person.phone}`}
                              className="p-2 rounded-xl bg-teal-600 text-white hover:bg-teal-700 shadow-sm"
                              title="Call"
                            >
                              <Phone className="w-4 h-4 fill-white" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

            {/* Places Matches */}
            {(typeFilter === 'all' || typeFilter === 'places') &&
              matchedPlaces.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#293B59] dark:text-slate-200 uppercase tracking-wider">
                    <Compass className="w-4 h-4 text-[#647DAB] dark:text-sky-300" />
                    <span>Matching Rooms &amp; Places ({matchedPlaces.length})</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {matchedPlaces.map((place) => (
                      <div
                        key={place.id}
                        className="p-3.5 rounded-2xl liquid-glass border border-white/90 dark:border-slate-700 shadow-sm flex items-center gap-3.5"
                      >
                        <img
                          src={place.photoUrl}
                          alt={place.name}
                          className="w-14 h-14 rounded-xl object-cover border border-[#DCE5F2] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-extrabold text-[#293B59] dark:text-white truncate">
                            {place.name}
                          </h4>
                          <p className="text-xs text-[#647DAB] dark:text-slate-300 line-clamp-1">
                            {place.description}
                          </p>
                          {place.directions && (
                            <p className="text-[11px] text-[#293B59] dark:text-slate-200 font-medium truncate mt-0.5">
                              Directions: {place.directions}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            playWaterDropSound();
                            speakText(
                              `${place.name}. ${place.description}. ${place.directions || ''}`
                            );
                          }}
                          className="p-2 rounded-xl text-[#647DAB] dark:text-sky-300 hover:bg-[#F2F6FC] dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

            {/* Memories Matches */}
            {(typeFilter === 'all' || typeFilter === 'memories') &&
              matchedMemories.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#293B59] dark:text-slate-200 uppercase tracking-wider">
                    <BookOpen className="w-4 h-4 text-[#647DAB] dark:text-sky-300" />
                    <span>Matching Memories ({matchedMemories.length})</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {matchedMemories.map((mem) => (
                      <div
                        key={mem.id}
                        onClick={() => {
                          playWaterDropSound();
                          onOpenMemory(mem);
                          onClose();
                        }}
                        className="p-3.5 rounded-2xl liquid-glass border border-white/90 dark:border-slate-700 shadow-sm hover:shadow-md transition cursor-pointer flex items-center gap-3.5 group"
                      >
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#293B59]/10 border border-white shrink-0">
                          <img
                            src={mem.photoUrl}
                            alt={mem.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-extrabold text-[#293B59] dark:text-white truncate group-hover:text-sky-600 transition">
                            {mem.title}
                          </h4>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#647DAB] dark:text-sky-300 mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3 shrink-0" />
                              <span>{new Date(mem.date).toLocaleDateString()}</span>
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#F2F6FC] dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700">
                              {mem.category || 'Personal'}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#293B59]/80 dark:text-slate-300 truncate mt-0.5">
                            {mem.description}
                          </p>
                          {(aiMatchedReasons.get(mem.id) ||
                            localSemantic.memoryMatches.get(mem.id)) && (
                            <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800 truncate max-w-full">
                              {aiMatchedReasons.get(mem.id) ||
                                localSemantic.memoryMatches.get(mem.id)}
                            </span>
                          )}
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#8999AE] group-hover:translate-x-1 transition-transform shrink-0" />
                      </div>
                    ))}
                  </div>
                </section>
              )}
          </div>
        )}
      </div>
    </div>
  );
};
