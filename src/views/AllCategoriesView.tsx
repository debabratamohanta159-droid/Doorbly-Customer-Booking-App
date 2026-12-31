import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { CategoryType } from '../types/supabase';
import {
  CategoryGroup,
  fetchCustomerCatalog,
  getInstantCatalogSnapshot
} from '../services/catalogService';
import { subscribeTurboCache } from '../services/supabaseTurboEngine';
import { ProcessingAnimation } from '../components/ProcessingAnimation';
import {
  ArrowLeft,
  Search,
  X,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  Wrench,
  Zap,
  Sparkles,
  Leaf,
  Bug,
  Truck,
  HeartHandshake,
  Scissors,
  Monitor,
  FileText,
  Palette,
  Code2,
  Camera,
  GraduationCap,
  Scale,
  Landmark,
  Shield,
  Building2,
  Package,
  Home as HomeIcon,
  Car,
  Stethoscope,
  Utensils,
  Layers,
  LayoutGrid
} from 'lucide-react';

interface Props {
  onBack: () => void;
  onSelectCategory: (category: CategoryGroup) => void;
}

function getCategoryIcon(name: string): React.ComponentType<{ className?: string }> {
  const n = name.toLowerCase();
  if (n.includes('repair') || n.includes('maintenance') || n.includes('handyman') || n.includes('plumb') || n.includes('carpenter')) return Wrench;
  if (n.includes('appliance') || n.includes('electric') || n.includes('ac ') || n.includes('cooling')) return Zap;
  if (n.includes('clean') || n.includes('sanit') || n.includes('wash')) return Sparkles;
  if (n.includes('garden') || n.includes('agri') || n.includes('farm') || n.includes('landscape')) return Leaf;
  if (n.includes('pest') || n.includes('termite') || n.includes('rodent')) return Bug;
  if (n.includes('moving') || n.includes('labour') || n.includes('labor') || n.includes('shift') || n.includes('pack')) return Truck;
  if (n.includes('logistics') || n.includes('delivery') || n.includes('cargo')) return Package;
  if (n.includes('personal') || n.includes('care') || n.includes('child') || n.includes('elder')) return HeartHandshake;
  if (n.includes('beauty') || n.includes('wellness') || n.includes('salon') || n.includes('groom')) return Scissors;
  if (n.includes('it ') || n.includes('computer') || n.includes('laptop') || n.includes('cctv') || n.includes('network')) return Monitor;
  if (n.includes('digital') || n.includes('freelance') || n.includes('data') || n.includes('writing')) return FileText;
  if (n.includes('graphic') || n.includes('creative') || n.includes('design') || n.includes('video')) return Palette;
  if (n.includes('web') || n.includes('software') || n.includes('app ') || n.includes('dev')) return Code2;
  if (n.includes('photo') || n.includes('media') || n.includes('event')) return Camera;
  if (n.includes('education') || n.includes('training') || n.includes('tutor') || n.includes('coach')) return GraduationCap;
  if (n.includes('legal') || n.includes('law') || n.includes('tax') || n.includes('compliance')) return Scale;
  if (n.includes('financ') || n.includes('account') || n.includes('bank') || n.includes('audit')) return Landmark;
  if (n.includes('security') || n.includes('guard')) return Shield;
  if (n.includes('corporate') || n.includes('business') || n.includes('office') || n.includes('facility')) return Building2;
  if (n.includes('real estate') || n.includes('property')) return HomeIcon;
  if (n.includes('auto') || n.includes('vehicle') || n.includes('car ') || n.includes('bike')) return Car;
  if (n.includes('health') || n.includes('medical') || n.includes('nurse')) return Stethoscope;
  if (n.includes('food') || n.includes('cater') || n.includes('cook') || n.includes('chef')) return Utensils;
  return Layers;
}

function formatTypeLabel(type: string): string {
  const upper = type.toUpperCase();
  if (upper === 'FREELANCE') return 'Freelance';
  if (upper === 'CORPORATE') return 'Corporate';
  return 'Doorstep';
}

const FILTER_OPTIONS: Array<{ id: CategoryType | 'ALL'; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'DOORSTEP', label: 'Doorstep' },
  { id: 'FREELANCE', label: 'Freelance' },
  { id: 'CORPORATE', label: 'Corporate' }
];

const CategoryVisual: React.FC<{
  name: string;
  image?: string | null;
  isBlueAccent: boolean;
}> = ({ name, image, isBlueAccent }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = getCategoryIcon(name);

  return (
    <div
      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors overflow-hidden ${
        isBlueAccent
          ? 'bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white'
          : 'bg-teal-50 text-[#0F766E] group-hover:bg-[#0F766E] group-hover:text-white'
      }`}
    >
      {image && !imgFailed ? (
        <img
          src={image}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Icon className="w-5 h-5" />
      )}
    </div>
  );
};

export const AllCategoriesView: React.FC<Props> = ({ onBack, onSelectCategory }) => {
  const initialSnapshot = getInstantCatalogSnapshot();

  const [categories, setCategories] = useState<CategoryGroup[]>(() => initialSnapshot?.categories ?? []);
  const [loading, setLoading] = useState<boolean>(() => !initialSnapshot);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedType, setSelectedType] = useState<CategoryType | 'ALL'>('ALL');

  const loadCategories = useCallback(async (forceRefresh: boolean = false) => {
    const hasInstant = Boolean(getInstantCatalogSnapshot());
    if (forceRefresh) {
      setRefreshing(true);
    } else if (!hasInstant) {
      setLoading(true);
    }
    setErrorMsg(null);

    try {
      const catalog = await fetchCustomerCatalog(forceRefresh);
      setCategories(catalog.categories);
    } catch {
      if (!hasInstant) {
        setErrorMsg('Unable to load service categories. Please check your connection and try again.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories(false);

    const unsub = subscribeTurboCache((key) => {
      if (key.startsWith('catalog_')) {
        const snap = getInstantCatalogSnapshot();
        if (snap) {
          setCategories(snap.categories);
          setLoading(false);
        }
      }
    });

    return unsub;
  }, [loadCategories]);

  // Ensure every active database category appears once with no duplicates
  const activeCategories = useMemo(() => {
    const seen = new Set<string>();
    return categories.filter((cat) => {
      if (cat.active === false) return false;
      const key = String(cat.id || cat.code || cat.name).trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [categories]);

  const countsByType = useMemo(() => {
    const counts: Record<CategoryType | 'ALL', number> = {
      ALL: activeCategories.length,
      DOORSTEP: 0,
      FREELANCE: 0,
      CORPORATE: 0
    };
    for (const cat of activeCategories) {
      const t = String(cat.type || 'DOORSTEP').toUpperCase();
      if (t === 'FREELANCE') counts.FREELANCE++;
      else if (t === 'CORPORATE') counts.CORPORATE++;
      else counts.DOORSTEP++;
    }
    return counts;
  }, [activeCategories]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeCategories.filter((cat) => {
      const matchesType =
        selectedType === 'ALL' || String(cat.type || 'DOORSTEP').toUpperCase() === selectedType;
      if (!matchesType) return false;
      if (!q) return true;
      return (
        cat.name.toLowerCase().includes(q) ||
        (cat.description && cat.description.toLowerCase().includes(q)) ||
        String(cat.type || '').toLowerCase().includes(q)
      );
    });
  }, [activeCategories, searchQuery, selectedType]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedType('ALL');
  };

  return (
    <div className="min-h-[100dvh] w-full bg-white text-slate-900 flex flex-col animate-page-enter">
      {/* Compact Sticky Top App Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-slate-800 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
              All Service Categories
            </h1>
          </div>

          <button
            type="button"
            onClick={() => void loadCategories(true)}
            disabled={loading || refreshing}
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-[#0F766E] hover:bg-teal-50 active:scale-95 transition-all cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
            aria-label="Refresh categories"
            title="Refresh categories"
          >
            <RefreshCw className={`w-4.5 h-4.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
        {/* Intro Strip + Search */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="space-y-1">
            <p className="text-xs font-medium text-blue-700">
              Doorbly Directory
            </p>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Browse every active service category
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 tabular-nums">
              {loading
                ? 'Loading categories from catalog...'
                : `${activeCategories.length} active ${activeCategories.length === 1 ? 'category' : 'categories'} available`}
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-80 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search categories..."
              aria-label="Search service categories"
              className="w-full h-11 pl-10 pr-10 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 focus:border-[#0F766E] rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter categories by service type"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto max-w-full"
          >
            {FILTER_OPTIONS.map((opt) => {
              const isActive = selectedType === opt.id;
              const count = countsByType[opt.id];
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedType(opt.id)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                    isActive
                      ? 'bg-[#0F766E] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                >
                  {opt.label}
                  {!loading && count > 0 ? ` (${count})` : ''}
                </button>
              );
            })}
          </div>

          {!loading && (searchQuery.trim() || selectedType !== 'ALL') && (
            <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-slate-500">
              <span className="tabular-nums">
                Showing {filteredCategories.length} of {activeCategories.length}
              </span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="font-semibold text-blue-700 hover:text-blue-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}
        </div>

        {/* Error State */}
        {errorMsg && (
          <div className="my-4 p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between gap-3 text-xs text-rose-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <p className="font-medium">{errorMsg}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadCategories(true)}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shrink-0 transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="py-4">
            <ProcessingAnimation
              variant="grid"
              label="Loading all active service categories..."
              count={8}
            />
          </div>
        ) : filteredCategories.length === 0 ? (
          /* Empty State */
          <div className="py-16 px-6 text-center bg-slate-50 border border-slate-200 rounded-2xl mt-2">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
              <LayoutGrid className="w-6 h-6" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              {searchQuery.trim()
                ? 'No matching categories found'
                : 'No active service categories available'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mt-1.5 leading-relaxed">
              {searchQuery.trim()
                ? `We could not find any category matching "${searchQuery.trim()}". Try a different keyword or reset filters.`
                : 'There are currently no active categories published in this section.'}
            </p>
            {(searchQuery.trim() || selectedType !== 'ALL') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-5 px-4 py-2 bg-[#0F766E] hover:bg-teal-800 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Show All Categories
              </button>
            )}
          </div>
        ) : (
          /* Responsive 2-column mobile grid & multi-column desktop layout */
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 pb-10">
            {filteredCategories.map((cat) => {
              const isBlueAccent =
                String(cat.type).toUpperCase() === 'CORPORATE' ||
                String(cat.type).toUpperCase() === 'FREELANCE';

              return (
                <button
                  key={cat.id || cat.code}
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className="group bg-white border border-slate-200 hover:border-[#0F766E] rounded-2xl p-4 text-left flex flex-col justify-between min-h-[136px] sm:min-h-[152px] transition-all duration-150 ease-out hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <div className="flex items-start justify-between gap-2">
                    <CategoryVisual
                      name={cat.name}
                      image={cat.image}
                      isBlueAccent={isBlueAccent}
                    />

                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#0F766E] group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                  </div>

                  <div className="mt-4 min-w-0">
                    <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5 flex-wrap leading-tight tabular-nums">
                      <span className={isBlueAccent ? 'text-blue-700' : 'text-[#0F766E]'}>
                        {formatTypeLabel(String(cat.type || 'DOORSTEP'))}
                      </span>
                      {cat.count > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {cat.count} {cat.count === 1 ? 'service' : 'services'}
                          </span>
                        </>
                      )}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#0F766E] transition-colors mt-1 leading-snug line-clamp-2">
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {cat.description}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
