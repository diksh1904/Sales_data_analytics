import {
  BarChart3,
  LayoutDashboard,
  MapPin,
  Package,
  ReceiptText,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { SalesDataset, ViewId } from '../types/sales';
import { formatNumber } from '../utils/analytics';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  activeDataset: SalesDataset;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: ViewId;
  label: string;
  icon: typeof LayoutDashboard;
  activeIconColor: string;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, activeIconColor: 'text-teal-400' },
  { id: 'trends', label: 'Sales Trends', icon: TrendingUp, activeIconColor: 'text-sky-400' },
  { id: 'products', label: 'Products & Margins', icon: Package, activeIconColor: 'text-violet-400' },
  { id: 'regions', label: 'Regions & Stores', icon: MapPin, activeIconColor: 'text-amber-400' },
  { id: 'transactions', label: 'Transactions', icon: ReceiptText, activeIconColor: 'text-emerald-400' },
  { id: 'import', label: 'Import Data', icon: Upload, activeIconColor: 'text-cyan-400' },
];

export function Sidebar({
  activeView,
  onSelectView,
  activeDataset,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (id: ViewId) => {
    onSelectView(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#0c121e] border-r border-slate-800/90">
      {/* Brand Zone */}
      <div className="flex h-14 items-center justify-between px-5 border-b border-slate-800/90 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded-md"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400 to-indigo-500 text-slate-950 shrink-0">
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight text-slate-50 whitespace-nowrap">
            Ledgerline
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-100 rounded-md hover:bg-slate-800 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon, activeIconColor }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
                isActive
                  ? 'bg-slate-800/90 text-slate-50 shadow-xs'
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${isActive ? activeIconColor : 'text-slate-500'}`}
                aria-hidden="true"
              />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Dataset Summary Footer */}
      <div className="px-5 py-4 border-t border-slate-800/90 text-xs text-slate-400 space-y-1 shrink-0">
        <div className="font-medium text-slate-200 truncate" title={activeDataset.name}>
          {activeDataset.name}
        </div>
        <div className="tabular-nums">
          <span>{formatNumber(activeDataset.records.length)} rows</span>
          <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
          <span>{activeDataset.source === 'builtin' ? 'Sample INR data' : 'CSV import'}</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-60">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[82vw] h-full shadow-2xl z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
