import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Calendar,
  MapPin,
  Heart,
  LayoutGrid,
  List,
  Clock,
  CopyCheck,
} from 'lucide-react';
import { Memory } from '../types';
import { playWaterDropSound, playTapSound } from '../utils/audio';
import { FEATURE_THEMES } from '../utils/featureThemes';
import {
  detectDuplicateMemories,
  getAllMemoryCategories,
} from '../services/aiAutomationService';
import { SmartEmptyState } from './SmartEmptyState';

interface MemoriesViewProps {
  memories: Memory[];
  onAddNew: () => void;
  onOpenDetail: (memory: Memory) => void;
  onToggleFavorite: (id: string) => void;
  onOpenTimeline?: () => void;
  onOpenDuplicates?: () => void;
}

export const MemoriesView: React.FC<MemoriesViewProps> = ({
  memories,
  onAddNew,
  onOpenDetail,
  onToggleFavorite,
  onOpenTimeline,
  onOpenDuplicates,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterFavorite, setFilterFavorite] = useState(false);
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'category'>('newest');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'journal'>('grid');

  const itemsTheme = FEATURE_THEMES.items;

  const categoriesInVault = useMemo(() => {
    const base = new Set<string>(getAllMemoryCategories());
    memories.forEach((m) => {
      if (m.category) base.add(m.category);
    });
    return Array.from(base).filter((cat) =>
      memories.some((m) => (m.category || 'Personal') === cat)
    );
  }, [memories]);

  const duplicateCount = useMemo(
    () => detectDuplicateMemories(memories).length,
    [memories]
  );

  // Filter and sort memories
  const filteredMemories = useMemo(() => {
    const filtered = memories.filter((mem) => {
      if (filterFavorite && !mem.isFavorite) return false;
      if (selectedMood && mem.mood !== selectedMood) return false;
      if (selectedCategory && (mem.category || 'Personal') !== selectedCategory) return false;

      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;

      return (
        mem.title.toLowerCase().includes(q) ||
        mem.description.toLowerCase().includes(q) ||
        (mem.category && mem.category.toLowerCase().includes(q)) ||
        (mem.locationName && mem.locationName.toLowerCase().includes(q)) ||
        (mem.mood && mem.mood.toLowerCase().includes(q)) ||
        mem.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortOrder === 'oldest') {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      if (sortOrder === 'category') {
        return (a.category || 'Personal').localeCompare(b.category || 'Personal');
      }
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  }, [memories, filterFavorite, selectedMood, selectedCategory, searchQuery, sortOrder]);

  const moodsList = Array.from(
    new Set(memories.map((m) => m.mood).filter(Boolean) as string[])
  );

  return (
    <div className="space-y-5 pb-28 findly-page-enter">
      {/* Title & Add Memory Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black tracking-widest uppercase text-[#647DAB] dark:text-sky-300">
            SACRED SILVER VAULT
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-[#293B59] dark:text-white tracking-tight">
            Memory Vault
          </h2>
          <p className="text-xs text-[#647DAB] dark:text-slate-300 font-medium">
            Your sanctuary for cherished moments, snapshots, and milestones
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onOpenTimeline && (
            <button
              type="button"
              onClick={() => {
                playTapSound();
                onOpenTimeline();
              }}
              className="py-2.5 px-3.5 rounded-2xl bg-white/90 dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700 text-xs font-extrabold text-[#293B59] dark:text-slate-100 flex items-center gap-1.5 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-[#647DAB] dark:text-sky-300" />
              <span>Timeline</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              playWaterDropSound();
              onAddNew();
            }}
            className={`findly-ripple py-2.5 px-4 rounded-2xl text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer ${itemsTheme.buttonClass}`}
          >
            <Plus className="w-4 h-4 text-[#83CFFF]" />
            <span>New Memory</span>
          </button>
        </div>
      </div>

      {duplicateCount > 0 && onOpenDuplicates && (
        <div className="p-3.5 rounded-2xl bg-sky-50/90 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-sky-900 dark:text-sky-200 font-semibold">
            <CopyCheck className="w-4 h-4 shrink-0" />
            <span>
              {duplicateCount} possible duplicate memor{duplicateCount === 1 ? 'y' : 'ies'} spotted.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              playTapSound();
              onOpenDuplicates();
            }}
            className="px-3 py-1 rounded-xl bg-sky-600 text-white font-bold shrink-0 cursor-pointer"
          >
            Review
          </button>
        </div>
      )}

      {/* Search, Sort and Layout Toggle */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#647DAB] dark:text-sky-300">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search memories, categories, locations, or stories..."
            className="w-full pl-10 pr-14 py-2.5 rounded-2xl bg-white/85 dark:bg-slate-900/90 border border-[#DCE5F2] dark:border-slate-700 text-[#293B59] dark:text-white placeholder-[#8999AE] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#647DAB]/40 focus:border-[#647DAB] transition shadow-inner"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs font-medium text-[#647DAB] dark:text-sky-300 hover:text-[#293B59] dark:hover:text-white cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        <select
          value={sortOrder}
          onChange={(e) => {
            playTapSound();
            setSortOrder(e.target.value as 'newest' | 'oldest' | 'category');
          }}
          aria-label="Sort memories"
          className="px-3 py-2.5 rounded-2xl bg-white/90 dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700 text-xs font-bold text-[#293B59] dark:text-white cursor-pointer"
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="category">Category</option>
        </select>

        {/* Layout toggle buttons */}
        <div className="p-1 rounded-2xl liquid-glass border border-white/90 dark:border-slate-700 flex items-center gap-0.5 shrink-0 shadow-xs">
          <button
            type="button"
            onClick={() => {
              playTapSound();
              setLayoutMode('grid');
            }}
            className={`p-2 rounded-xl transition cursor-pointer ${
              layoutMode === 'grid'
                ? 'bg-[#293B59] text-white shadow-xs'
                : 'text-[#647DAB] dark:text-slate-300 hover:bg-[#F2F6FC] dark:hover:bg-slate-800'
            }`}
            title="Grid View"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              playTapSound();
              setLayoutMode('journal');
            }}
            className={`p-2 rounded-xl transition cursor-pointer ${
              layoutMode === 'journal'
                ? 'bg-[#293B59] text-white shadow-xs'
                : 'text-[#647DAB] dark:text-slate-300 hover:bg-[#F2F6FC] dark:hover:bg-slate-800'
            }`}
            title="Journal View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter Chips: Favorites + Categories + Moods */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 text-xs">
        <button
          type="button"
          onClick={() => {
            playTapSound();
            setFilterFavorite(!filterFavorite);
          }}
          className={`px-3 py-1.5 rounded-xl font-semibold flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
            filterFavorite
              ? 'bg-rose-500 text-white shadow-sm ring-1 ring-rose-400'
              : 'bg-white/85 dark:bg-slate-800/85 text-[#293B59] dark:text-slate-200 hover:bg-[#F2F6FC] dark:hover:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${filterFavorite ? 'fill-current' : 'text-rose-500'}`} />
          <span>Favorites</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playTapSound();
            setSelectedMood(null);
            setSelectedCategory(null);
          }}
          className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition cursor-pointer ${
            selectedMood === null && selectedCategory === null
              ? 'bg-[#293B59] text-white shadow-sm ring-1 ring-[#293B59]'
              : 'bg-white/85 dark:bg-slate-800/85 text-[#293B59] dark:text-slate-200 hover:bg-[#F2F6FC] dark:hover:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700'
          }`}
        >
          All
        </button>

        {categoriesInVault.map((cat) => (
          <button
            key={`cat-${cat}`}
            type="button"
            onClick={() => {
              playTapSound();
              setSelectedCategory(cat === selectedCategory ? null : cat);
            }}
            className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition cursor-pointer ${
              selectedCategory === cat
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white/85 dark:bg-slate-800/85 text-[#293B59] dark:text-slate-200 hover:bg-[#F2F6FC] border border-[#DCE5F2] dark:border-slate-700'
            }`}
          >
            {cat}
          </button>
        ))}

        {moodsList.map((mood) => (
          <button
            key={mood}
            type="button"
            onClick={() => {
              playTapSound();
              setSelectedMood(mood === selectedMood ? null : mood);
            }}
            className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition cursor-pointer ${
              selectedMood === mood
                ? 'bg-[#293B59] text-white shadow-sm ring-1 ring-[#293B59]'
                : 'bg-white/85 dark:bg-slate-800/85 text-[#293B59] dark:text-slate-200 hover:bg-[#F2F6FC] dark:hover:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700'
            }`}
          >
            {mood}
          </button>
        ))}
      </div>

      {/* Memory Content */}
      {filteredMemories.length === 0 ? (
        <SmartEmptyState
          theme="items"
          title="No memories found"
          description={
            searchQuery || filterFavorite
              ? 'Try clearing your active filters or search terms.'
              : 'Preserve your very first cherished photo or story in your Silver Vault.'
          }
          actionLabel="Preserve A Moment"
          onAction={onAddNew}
        />
      ) : layoutMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {filteredMemories.map((mem, idx) => (
            <div
              key={mem.id}
              style={{ animationDelay: `${Math.min(idx * 40, 220)}ms` }}
              onClick={() => {
                playWaterDropSound();
                onOpenDetail(mem);
              }}
              className={`findly-page-enter relative rounded-3xl overflow-hidden border border-[#AABBD1]/70 dark:border-slate-700 shadow-md hover:shadow-xl transition-all cursor-pointer group flex flex-col justify-between ${itemsTheme.cardClass}`}
            >
              <div className="relative w-full aspect-4/3 bg-[#293B59]/10 overflow-hidden">
                <img
                  src={mem.photoUrl}
                  alt={mem.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#293B59]/80 via-transparent to-black/20" />

                {/* Favorite badge */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playWaterDropSound();
                    onToggleFavorite(mem.id);
                  }}
                  className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition shadow-md cursor-pointer ${
                    mem.isFavorite
                      ? 'bg-rose-500 text-white'
                      : 'bg-white/85 dark:bg-slate-800/85 text-[#293B59] dark:text-slate-100 hover:bg-white'
                  }`}
                  title="Favorite"
                >
                  <Heart className={`w-4 h-4 ${mem.isFavorite ? 'fill-current' : ''}`} />
                </button>

                {mem.mood && (
                  <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-[#293B59] dark:text-slate-100 text-[10px] font-extrabold shadow-xs border border-white dark:border-slate-700">
                    {mem.mood}
                  </div>
                )}

                <div className="absolute bottom-2.5 left-3 right-3 text-white">
                  <div className="text-[11px] text-[#83CFFF] font-semibold flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>
                      {new Date(mem.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white truncate drop-shadow-sm mt-0.5">
                    {mem.title}
                  </h3>
                </div>
              </div>

              <div className="p-3.5 bg-white/80 dark:bg-slate-900/80 flex-1 flex flex-col justify-between">
                <p className="text-xs text-[#293B59]/85 dark:text-slate-300 line-clamp-2 leading-relaxed">
                  {mem.description}
                </p>

                {mem.locationName && (
                  <div className="mt-2.5 flex items-center gap-1 text-[11px] text-[#647DAB] dark:text-sky-300 font-medium">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{mem.locationName}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Journal Feed Layout */
        <div className="space-y-4 max-w-2xl mx-auto">
          {filteredMemories.map((mem, idx) => (
            <div
              key={mem.id}
              style={{ animationDelay: `${Math.min(idx * 40, 220)}ms` }}
              onClick={() => {
                playWaterDropSound();
                onOpenDetail(mem);
              }}
              className={`findly-page-enter rounded-3xl border border-[#AABBD1]/70 dark:border-slate-700 p-5 shadow-md hover:shadow-xl transition-all cursor-pointer group ${itemsTheme.cardClass}`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#293B59] dark:text-slate-100 bg-[#DCE5F2]/60 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg flex items-center gap-1 border border-white/80 dark:border-slate-700">
                    <Calendar className="w-3 h-3 text-[#647DAB] dark:text-sky-300" />
                    {new Date(mem.date).toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  {mem.locationName && (
                    <span className="text-xs text-[#647DAB] dark:text-sky-300 font-medium flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {mem.locationName}
                    </span>
                  )}
                </div>

                {mem.isFavorite && <Heart className="w-4 h-4 text-rose-500 fill-current" />}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="relative aspect-4/3 sm:aspect-square rounded-2xl overflow-hidden bg-[#293B59]/10 border border-[#AABBD1]/70 dark:border-slate-700 shrink-0">
                  <img
                    src={mem.photoUrl}
                    alt={mem.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-col justify-center">
                  <h3 className="text-base font-extrabold text-[#293B59] dark:text-white tracking-tight mb-1.5">
                    {mem.title}
                  </h3>
                  <p className="text-xs text-[#293B59]/80 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {mem.description}
                  </p>
                  {mem.tags && mem.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {mem.tags.map((t) => (
                        <span
                          key={t}
                          className="text-[10px] text-[#647DAB] dark:text-sky-300 bg-[#F2F6FC] dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700 px-2 py-0.5 rounded-md font-medium"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
