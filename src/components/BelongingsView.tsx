import React, { useState } from 'react';
import {
  Search,
  MapPin,
  Clock,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Navigation,
  Compass,
  LayoutGrid,
  List,
} from 'lucide-react';
import { Belonging, BelongingCategory } from '../types';
import { playWaterDropSound, playTapSound } from '../utils/audio';
import { FEATURE_THEMES } from '../utils/featureThemes';
import { SmartEmptyState } from './SmartEmptyState';

interface BelongingsViewProps {
  belongings: Belonging[];
  onAddNew: () => void;
  onEdit: (item: Belonging) => void;
  onDelete: (id: string) => void;
  onUpdateLocation: (item: Belonging) => void;
  onToggleStatus: (item: Belonging) => void;
  onSmartFind?: (query: string) => void;
}

const CATEGORIES: ('All' | BelongingCategory)[] = [
  'All',
  'Essentials',
  'Tech & Gadgets',
  'Accessories',
  'Work & School',
  'Documents',
  'Personal',
];

export const BelongingsView: React.FC<BelongingsViewProps> = ({
  belongings,
  onAddNew,
  onEdit,
  onDelete,
  onUpdateLocation,
  onToggleStatus,
  onSmartFind,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | BelongingCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'looking' | 'safe'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const itemsTheme = FEATURE_THEMES.items;
  const finderTheme = FEATURE_THEMES.smartFinder;

  // Filter items
  const filteredItems = belongings.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'looking' && item.status === 'looking') ||
      (statusFilter === 'safe' && item.status === 'safe');

    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.lastKnownLocation.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.tags.some((t) => t.toLowerCase().includes(q));

    return matchesCategory && matchesStatus && matchesQuery;
  });

  return (
    <div className="space-y-5 pb-28 findly-page-enter">
      {/* Title & Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-widest uppercase border mb-1 ${itemsTheme.badgeClass}`}
          >
            SILVER &amp; STEEL VAULT
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-[#172439] dark:text-white tracking-tight">
            My Items &amp; Belongings
          </h2>
          <p className="text-xs text-[#475D7D] dark:text-slate-300 font-medium">
            Track exact spots for your keys, tech, accessories &amp; everyday gear
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSmartFind && (
            <button
              type="button"
              onClick={() => {
                playWaterDropSound();
                onSmartFind(searchQuery || '');
              }}
              className={`findly-ripple py-2.5 px-3.5 rounded-2xl text-xs font-extrabold flex items-center gap-1.5 border cursor-pointer transition ${finderTheme.badgeClass}`}
              title="Open Smart Lost Item Finder"
            >
              <Compass className="w-4 h-4 text-sky-600 dark:text-sky-300" />
              <span className="hidden sm:inline">Smart Finder</span>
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
            <Plus className="w-4 h-4" />
            <span>Add Item</span>
          </button>
        </div>
      </div>

      {/* Search Bar & Grid/List View Toggle */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#647DAB] dark:text-sky-300">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search item name, spot (e.g. Study table), or category..."
            className="w-full pl-10 pr-14 py-3 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-[#DCE5F2] dark:border-slate-700 text-[#172439] dark:text-white placeholder-[#8999AE] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#647DAB]/40 focus:border-[#647DAB] transition shadow-[inset_0_1px_3px_rgba(41,59,89,0.06)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs font-bold text-[#647DAB] dark:text-sky-300 hover:text-[#172439] dark:hover:text-white cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {/* Modern Grid / List View Switcher */}
        <div className="p-1 rounded-2xl liquid-glass border border-white/90 dark:border-slate-700 flex items-center gap-0.5 shrink-0 shadow-xs">
          <button
            type="button"
            onClick={() => {
              playTapSound();
              setViewMode('grid');
            }}
            className={`p-2 rounded-xl transition cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-[#293B59] text-white shadow-xs'
                : 'text-[#647DAB] dark:text-slate-300 hover:bg-[#F2F6FC] dark:hover:bg-slate-800'
            }`}
            title="Grid View"
            aria-label="Grid View"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              playTapSound();
              setViewMode('list');
            }}
            className={`p-2 rounded-xl transition cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[#293B59] text-white shadow-xs'
                : 'text-[#647DAB] dark:text-slate-300 hover:bg-[#F2F6FC] dark:hover:bg-slate-800'
            }`}
            title="List View"
            aria-label="List View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Category Chips Scroller */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              playTapSound();
              setSelectedCategory(cat);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === cat
                ? 'bg-gradient-to-r from-[#293B59] to-[#647DAB] text-white shadow-md ring-1 ring-white/50'
                : 'bg-white/85 dark:bg-slate-800/85 text-[#293B59] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700 shadow-xs'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Quick Status Filter Toggles */}
      <div className="flex items-center justify-between text-xs px-1">
        <span className="text-[#475D7D] dark:text-slate-300 font-medium">
          Showing <span className="font-extrabold text-[#172439] dark:text-white">{filteredItems.length}</span> item{filteredItems.length !== 1 ? 's' : ''}
        </span>

        <div className="flex items-center gap-1.5 bg-[#DCE5F2]/60 dark:bg-slate-800/80 p-1 rounded-xl border border-white dark:border-slate-700">
          <button
            type="button"
            onClick={() => {
              playTapSound();
              setStatusFilter('all');
            }}
            className={`px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-white dark:bg-slate-700 text-[#172439] dark:text-white shadow-xs'
                : 'text-[#647DAB] dark:text-slate-300 hover:text-[#172439] dark:hover:text-white'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => {
              playTapSound();
              setStatusFilter('looking');
            }}
            className={`px-3 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer ${
              statusFilter === 'looking'
                ? 'bg-sky-500 text-white shadow-xs'
                : 'text-[#647DAB] dark:text-slate-300 hover:text-[#172439] dark:hover:text-white'
            }`}
          >
            <AlertCircle className="w-3 h-3" />
            <span>Looking For</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playTapSound();
              setStatusFilter('safe');
            }}
            className={`px-3 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer ${
              statusFilter === 'safe'
                ? 'bg-white dark:bg-slate-700 text-[#293B59] dark:text-white shadow-xs'
                : 'text-[#647DAB] dark:text-slate-300 hover:text-[#172439] dark:hover:text-white'
            }`}
          >
            <CheckCircle2 className="w-3 h-3" />
            <span>In Place</span>
          </button>
        </div>
      </div>

      {/* Items Content */}
      {filteredItems.length === 0 ? (
        <SmartEmptyState
          theme="items"
          title="No belongings found yet"
          description={
            searchQuery
              ? 'Try clearing your search or checking another category above.'
              : 'Save a photo and exact spot for your keys, glasses, wallet, or important essentials.'
          }
          actionLabel="Track New Item"
          onAction={onAddNew}
        />
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
              : 'space-y-3'
          }
        >
          {filteredItems.map((item, idx) => (
            <div
              key={item.id}
              style={{ animationDelay: `${Math.min(idx * 35, 210)}ms` }}
              className={`findly-page-enter relative rounded-3xl border transition-all p-4.5 shadow-md hover:shadow-xl flex flex-col justify-between ${
                item.status === 'looking'
                  ? 'border-sky-400/80 dark:border-sky-500/70 ring-2 ring-sky-400/35 bg-gradient-to-br from-white via-sky-50/75 to-[#F2F6FC] dark:from-slate-900 dark:via-sky-950/45 dark:to-slate-900'
                  : `${itemsTheme.cardClass} border-[#AABBD1]/60 dark:border-slate-700`
              }`}
            >
              {/* Top Row: Metallic Photo Frame + Information */}
              <div className="flex items-start gap-4">
                <div
                  className={`relative rounded-2xl overflow-hidden bg-[#DCE5F2] dark:bg-slate-800 border-2 border-[#AABBD1]/70 dark:border-slate-600 shadow-sm shrink-0 group ${
                    viewMode === 'list' ? 'w-16 h-16' : 'w-20 h-20'
                  }`}
                >
                  <img
                    src={item.photoUrl}
                    alt={item.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#172439]/20 to-transparent pointer-events-none" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="text-base font-black text-[#172439] dark:text-white truncate">
                      {item.name}
                    </h3>
                    <span className="text-[11px] font-bold text-[#647DAB] dark:text-sky-300 shrink-0">
                      {item.category}
                    </span>
                  </div>

                  {/* Spot badge */}
                  <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/85 dark:bg-slate-800/90 text-[#293B59] dark:text-slate-100 font-black text-xs shadow-xs border border-[#DCE5F2] dark:border-slate-700">
                    <MapPin className="w-3.5 h-3.5 text-[#647DAB] dark:text-sky-300 shrink-0" />
                    <span className="truncate max-w-[200px]">{item.lastKnownLocation}</span>
                  </div>

                  <p
                    className={`mt-2 text-xs text-[#475D7D] dark:text-slate-300 leading-relaxed font-medium ${
                      viewMode === 'list' ? 'line-clamp-1' : 'line-clamp-2'
                    }`}
                  >
                    {item.description}
                  </p>
                </div>
              </div>

              {/* Tags & Action Bar */}
              <div className="mt-3.5 pt-3 border-t border-[#DCE5F2] dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 text-[11px] text-[#647DAB] dark:text-slate-400 font-semibold">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Updated{' '}
                    {new Date(item.lastUpdated).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playWaterDropSound();
                      onToggleStatus(item);
                    }}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold transition flex items-center gap-1 cursor-pointer ${
                      item.status === 'looking'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-[#293B59] dark:text-slate-200 hover:bg-[#DCE5F2] dark:hover:bg-slate-700 border border-[#DCE5F2] dark:border-slate-600'
                    }`}
                    title="Toggle Looking status"
                  >
                    {item.status === 'looking' ? (
                      <>
                        <AlertCircle className="w-3 h-3" />
                        <span>Searching</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-[#647DAB] dark:text-sky-300" />
                        <span>In Place</span>
                      </>
                    )}
                  </button>

                  {onSmartFind && (
                    <button
                      type="button"
                      onClick={() => {
                        playWaterDropSound();
                        onSmartFind(item.name);
                      }}
                      className={`px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 border cursor-pointer ${finderTheme.badgeClass}`}
                      title="Open Smart Lost Item Finder"
                    >
                      <Compass className="w-3 h-3" />
                      <span>Find</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onUpdateLocation(item)}
                    className="px-3 py-1 rounded-xl bg-white/90 dark:bg-slate-800 text-[#172439] dark:text-white text-xs font-bold flex items-center gap-1 hover:bg-white dark:hover:bg-slate-700 border border-[#DCE5F2] dark:border-slate-600 shadow-xs cursor-pointer"
                    title="Update current spot"
                  >
                    <Navigation className="w-3 h-3 text-[#647DAB] dark:text-sky-300" />
                    <span>Change Spot</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="w-7 h-7 rounded-xl bg-white dark:bg-slate-800 hover:bg-[#DCE5F2] dark:hover:bg-slate-700 text-[#293B59] dark:text-slate-200 flex items-center justify-center transition border border-[#DCE5F2] dark:border-slate-600 shadow-xs cursor-pointer"
                    title="Edit Item"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="w-7 h-7 rounded-xl bg-white dark:bg-slate-800 hover:bg-[#DCE5F2] dark:hover:bg-slate-700 text-[#647DAB] dark:text-slate-300 hover:text-[#172439] dark:hover:text-white flex items-center justify-center transition border border-[#DCE5F2] dark:border-slate-600 shadow-xs cursor-pointer"
                    title="Delete Item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Confirm Delete prompt */}
              {confirmDeleteId === item.id && (
                <div className="mt-3 p-3 rounded-2xl bg-white dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-600 text-[#172439] dark:text-white flex items-center justify-between gap-2 shadow-md findly-page-enter">
                  <span className="text-xs font-bold">Remove {item.name}?</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(item.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-3 py-1 rounded-lg bg-[#293B59] text-white text-xs font-bold cursor-pointer"
                    >
                      Remove
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-3 py-1 rounded-lg bg-[#F2F6FC] dark:bg-slate-700 border border-[#DCE5F2] dark:border-slate-600 text-[#475D7D] dark:text-slate-200 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
