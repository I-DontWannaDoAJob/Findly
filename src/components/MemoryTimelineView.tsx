import React, { useMemo, useState } from 'react';
import {
  Clock,
  Calendar,
  MapPin,
  Search,
  ArrowLeft,
  Heart,
  SlidersHorizontal,
} from 'lucide-react';
import { Memory, NavTab } from '../types';
import { getAllMemoryCategories } from '../services/aiAutomationService';
import { playTapSound, playWaterDropSound } from '../utils/audio';
import { SmartEmptyState } from './SmartEmptyState';

interface MemoryTimelineViewProps {
  memories: Memory[];
  onOpenMemory: (memory: Memory) => void;
  onAddNewMemory: () => void;
  onNavigateTab: (tab: NavTab) => void;
}

type TimelineGroupKey = 'Today' | 'Yesterday' | 'This Week' | 'This Month' | 'Older';

export const MemoryTimelineView: React.FC<MemoryTimelineViewProps> = ({
  memories,
  onOpenMemory,
  onAddNewMemory,
  onNavigateTab,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'category'>('newest');

  const categories = useMemo(() => {
    const all = new Set<string>(['All', ...getAllMemoryCategories()]);
    memories.forEach((m) => {
      if (m.category) all.add(m.category);
    });
    return Array.from(all);
  }, [memories]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = memories.filter((m) => {
      if (selectedCategory !== 'All' && (m.category || 'Personal') !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        (m.category && m.category.toLowerCase().includes(q)) ||
        (m.locationName && m.locationName.toLowerCase().includes(q)) ||
        m.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'oldest') {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      if (sortOrder === 'category') {
        return (a.category || 'Personal').localeCompare(b.category || 'Personal');
      }
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  }, [memories, searchQuery, selectedCategory, sortOrder]);

  const groupedSections = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const weekAgo = Date.now() - 7 * 86400000;
    const monthAgo = Date.now() - 30 * 86400000;

    const groups: Record<TimelineGroupKey, Memory[]> = {
      Today: [],
      Yesterday: [],
      'This Week': [],
      'This Month': [],
      Older: [],
    };

    for (const mem of filteredAndSorted) {
      if (mem.date === todayStr) {
        groups.Today.push(mem);
      } else if (mem.date === yesterdayStr) {
        groups.Yesterday.push(mem);
      } else {
        const ms = new Date(mem.date).getTime();
        if (Number.isFinite(ms) && ms >= weekAgo) {
          groups['This Week'].push(mem);
        } else if (Number.isFinite(ms) && ms >= monthAgo) {
          groups['This Month'].push(mem);
        } else {
          groups.Older.push(mem);
        }
      }
    }

    const order: TimelineGroupKey[] =
      sortOrder === 'oldest'
        ? ['Older', 'This Month', 'This Week', 'Yesterday', 'Today']
        : ['Today', 'Yesterday', 'This Week', 'This Month', 'Older'];

    return order
      .map((label) => ({ label, items: groups[label] }))
      .filter((sec) => sec.items.length > 0);
  }, [filteredAndSorted, sortOrder]);

  return (
    <div className="space-y-5 pb-28 findly-page-enter">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              playTapSound();
              onNavigateTab('memories');
            }}
            className="w-10 h-10 rounded-2xl liquid-glass border border-white/90 dark:border-slate-700 flex items-center justify-center text-[#293B59] dark:text-slate-200 cursor-pointer"
            aria-label="Back to Memory Vault"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#172439] dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-600 dark:text-sky-300" />
              <span>AI Memory Timeline</span>
            </h1>
            <p className="text-xs text-[#475D7D] dark:text-slate-300">
              Chronological memory view across Today, This Week, This Month &amp; Earlier
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playTapSound();
            onAddNewMemory();
          }}
          className="min-h-[42px] px-4 py-2 rounded-2xl liquid-glass-chrome text-white text-xs font-black cursor-pointer"
        >
          + Save Memory
        </button>
      </div>

      {/* Controls: Search + Sort */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#647DAB] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter timeline by keyword, place, category or tag..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/90 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-xs sm:text-sm text-[#172439] dark:text-white placeholder-[#8999AE]"
          />
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl liquid-glass border border-white/90 dark:border-slate-700 shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#647DAB]" />
          <select
            value={sortOrder}
            onChange={(e) => {
              playTapSound();
              setSortOrder(e.target.value as 'newest' | 'oldest' | 'category');
            }}
            aria-label="Sort timeline"
            className="bg-transparent text-xs font-extrabold text-[#172439] dark:text-white focus:outline-none cursor-pointer"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="category">By Category</option>
          </select>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                playTapSound();
                setSelectedCategory(cat);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                active
                  ? 'bg-[#293B59] text-white shadow-sm'
                  : 'bg-white/85 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border border-[#DCE5F2] dark:border-slate-700'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Grouped Timeline */}
      {groupedSections.length === 0 ? (
        <SmartEmptyState
          theme="items"
          title="No timeline memories match"
          description="Try selecting All categories or clearing the search filter."
          actionLabel="Clear Filters"
          onAction={() => {
            setSelectedCategory('All');
            setSearchQuery('');
          }}
        />
      ) : (
        <div className="space-y-6">
          {groupedSections.map((group) => (
            <section key={group.label} className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <span className="text-xs font-black uppercase tracking-widest text-[#647DAB] dark:text-sky-300">
                  {group.label}
                </span>
                <span className="text-[11px] font-bold text-[#8999AE]">
                  ({group.items.length})
                </span>
                <div className="flex-1 h-px bg-[#DCE5F2] dark:bg-slate-700" />
              </div>

              <div className="space-y-3 pl-3 border-l-2 border-sky-300/70 dark:border-sky-700/60">
                {group.items.map((mem) => (
                  <button
                    key={mem.id}
                    type="button"
                    onClick={() => {
                      playWaterDropSound();
                      onOpenMemory(mem);
                    }}
                    className="w-full p-3.5 sm:p-4 rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 shadow-sm hover:shadow-lg transition text-left flex items-center gap-3.5 cursor-pointer group"
                  >
                    <img
                      src={mem.photoUrl}
                      alt={mem.title}
                      className="w-16 h-16 rounded-2xl object-cover border border-white dark:border-slate-700 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#647DAB] dark:text-sky-300 flex items-center gap-1.5">
                          <Calendar className="w-3 h-3" />
                          {new Date(mem.date).toLocaleDateString()}
                          {mem.category && <span>· {mem.category}</span>}
                        </span>
                        {mem.isFavorite && (
                          <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />
                        )}
                      </div>
                      <h3 className="text-sm sm:text-base font-extrabold text-[#172439] dark:text-white truncate mt-0.5 group-hover:text-sky-700 dark:group-hover:text-sky-300">
                        {mem.title}
                      </h3>
                      <p className="text-xs text-[#475D7D] dark:text-slate-300 line-clamp-1 mt-0.5">
                        {mem.description}
                      </p>
                      {mem.locationName && (
                        <p className="text-[11px] font-semibold text-[#647DAB] dark:text-sky-300 flex items-center gap-1 mt-1 truncate">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>{mem.locationName}</span>
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
