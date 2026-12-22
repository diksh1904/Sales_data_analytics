import { ReactNode } from 'react';

interface ChartTooltipProps {
  active?: boolean;
  label?: string;
  children?: ReactNode;
}

export function ChartTooltipShell({ active, label, children }: ChartTooltipProps) {
  if (!active) return null;
  return (
    <div className="rounded-lg border border-slate-700 bg-[#0c121e]/95 backdrop-blur-sm px-3.5 py-2.5 shadow-xl text-xs text-slate-300 min-w-[170px]">
      {label && <div className="font-semibold text-slate-50 mb-1.5 pb-1 border-b border-slate-800">{label}</div>}
      <div className="space-y-1 tabular-nums">{children}</div>
    </div>
  );
}
