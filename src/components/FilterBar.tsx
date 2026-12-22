import { RotateCcw } from 'lucide-react';
import { DatePreset, SalesFilters } from '../types/sales';
import { formatNumber } from '../utils/analytics';

interface FilterBarProps {
  filters: SalesFilters;
  onChange: (next: SalesFilters) => void;
  onReset: () => void;
  regions: string[];
  categories: string[];
  channels: string[];
  matchedCount: number;
  totalCount: number;
  hasActiveFilters: boolean;
  has2024And2025: boolean;
}

const PRESET_OPTIONS: Array<{ value: DatePreset; label: string }> = [
  { value: 'all', label: 'All Time' },
  { value: '2025', label: 'Full Year 2025' },
  { value: '2024', label: 'Full Year 2024' },
  { value: 'q4_2025', label: 'Q4 2025' },
  { value: 'last_90', label: 'Last 90 Days' },
  { value: 'custom', label: 'Custom Range' },
];

export function FilterBar({
  filters,
  onChange,
  onReset,
  regions,
  categories,
  channels,
  matchedCount,
  totalCount,
  hasActiveFilters,
  has2024And2025,
}: FilterBarProps) {
  const selectClass =
    'h-9 px-3 rounded-lg border border-slate-700/80 bg-[#0f1623] text-sm text-slate-200 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 hover:border-slate-500 transition-colors cursor-pointer whitespace-nowrap shrink-0';

  const availablePresets = has2024And2025
    ? PRESET_OPTIONS
    : PRESET_OPTIONS.filter((p) => p.value === 'all' || p.value === 'last_90' || p.value === 'custom');

  return (
    <div className="no-print border-b border-slate-800/80 bg-[#0b101b]/80 px-4 sm:px-6 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="sr-only" htmlFor="filter-date">Date Range</label>
          <select
            id="filter-date"
            value={filters.datePreset}
            onChange={(e) => onChange({ ...filters, datePreset: e.target.value as DatePreset })}
            className={selectClass}
          >
            {availablePresets.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {filters.datePreset === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                aria-label="Start date"
                value={filters.startDate}
                onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
                className="h-9 px-2.5 rounded-lg border border-slate-700/80 bg-[#0f1623] text-sm text-slate-200 tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              />
              <span className="text-slate-500 text-xs">to</span>
              <input
                type="date"
                aria-label="End date"
                value={filters.endDate}
                onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
                className="h-9 px-2.5 rounded-lg border border-slate-700/80 bg-[#0f1623] text-sm text-slate-200 tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              />
            </div>
          )}

          <label className="sr-only" htmlFor="filter-region">Region</label>
          <select
            id="filter-region"
            value={filters.region}
            onChange={(e) => onChange({ ...filters, region: e.target.value })}
            className={selectClass}
          >
            <option value="All">All Regions</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="filter-category">Category</label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className={selectClass}
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="filter-channel">Channel</label>
          <select
            id="filter-channel"
            value={filters.channel}
            onChange={(e) => onChange({ ...filters, channel: e.target.value })}
            className={selectClass}
          >
            <option value="All">All Channels</option>
            {channels.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="h-9 inline-flex items-center gap-1.5 px-3 rounded-lg text-sm font-medium text-teal-400 hover:text-teal-300 hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
          Showing <span className="text-slate-200 font-medium">{formatNumber(matchedCount)}</span> of {formatNumber(totalCount)} orders
        </div>
      </div>
    </div>
  );
}
