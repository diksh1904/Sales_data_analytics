import { FilterX } from 'lucide-react';

interface EmptyFilteredStateProps {
  onReset: () => void;
  title?: string;
  description?: string;
}

export function EmptyFilteredState({
  onReset,
  title = 'No matching transactions',
  description = 'Your current filter selection returned zero retail orders. Adjust or reset the filters to view sales metrics.',
}: EmptyFilteredStateProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0f1623] px-6 py-16 text-center">
      <FilterX className="h-8 w-8 text-slate-600 mx-auto mb-3" aria-hidden="true" />
      <h3 className="text-base font-semibold text-slate-100">{title}</h3>
      <p className="mt-1 text-sm text-slate-400 max-w-md mx-auto">{description}</p>
      <button
        type="button"
        onClick={onReset}
        className="mt-5 px-4 py-2 rounded-lg bg-teal-400 text-slate-950 text-sm font-semibold hover:bg-teal-300 transition-colors whitespace-nowrap"
      >
        Reset Filters
      </button>
    </div>
  );
}
