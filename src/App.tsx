import { useEffect, useMemo, useState } from 'react';
import { Download, Menu, Upload } from 'lucide-react';
import { BUILTIN_DATASET } from './data/sampleRetailData';
import { SalesDataset, SalesFilters, ViewId } from './types/sales';
import { computeKpis, filterRecords, getDateBounds } from './utils/analytics';
import { Sidebar } from './components/Sidebar';
import { FilterBar } from './components/FilterBar';
import { ExportModal } from './components/ExportModal';
import { EmptyFilteredState } from './components/EmptyFilteredState';
import { OverviewView } from './components/views/OverviewView';
import { TrendsView } from './components/views/TrendsView';
import { ProductsView } from './components/views/ProductsView';
import { RegionsView } from './components/views/RegionsView';
import { TransactionsView } from './components/views/TransactionsView';
import { ImportDataView } from './components/views/ImportDataView';

const STORAGE_KEY_DATASETS = 'ledgerline_custom_datasets_v1';
const STORAGE_KEY_ACTIVE = 'ledgerline_active_dataset_v1';

const VIEW_TITLES: Record<ViewId, string> = {
  overview: 'Overview',
  trends: 'Sales Trends',
  products: 'Products & Margins',
  regions: 'Regions & Stores',
  transactions: 'Transactions',
  import: 'Import Data',
};

function loadSavedDatasets(): SalesDataset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DATASETS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [customDatasets, setCustomDatasets] = useState<SalesDataset[]>(() => loadSavedDatasets());
  const [activeDatasetId, setActiveDatasetId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_ACTIVE) || BUILTIN_DATASET.id;
    } catch {
      return BUILTIN_DATASET.id;
    }
  });

  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const allDatasets = useMemo(() => [BUILTIN_DATASET, ...customDatasets], [customDatasets]);

  const activeDataset = useMemo(
    () => allDatasets.find((d) => d.id === activeDatasetId) ?? BUILTIN_DATASET,
    [allDatasets, activeDatasetId]
  );

  const dateBounds = useMemo(() => getDateBounds(activeDataset.records), [activeDataset.records]);

  const [filters, setFilters] = useState<SalesFilters>({
    datePreset: 'all',
    startDate: '',
    endDate: '',
    region: 'All',
    category: 'All',
    channel: 'All',
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DATASETS, JSON.stringify(customDatasets));
    } catch {
      // Ignore quota exceeded if user imports an unusually large CSV
    }
  }, [customDatasets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVE, activeDatasetId);
    } catch {
      // Ignore storage failures
    }
  }, [activeDatasetId]);

  const filterOptions = useMemo(() => {
    const regions = new Set<string>();
    const categories = new Set<string>();
    const channels = new Set<string>();
    let has2024 = false;
    let has2025 = false;

    for (const r of activeDataset.records) {
      regions.add(r.region);
      categories.add(r.category);
      channels.add(r.channel);
      if (r.date.startsWith('2024')) has2024 = true;
      if (r.date.startsWith('2025')) has2025 = true;
    }

    return {
      regions: Array.from(regions).sort(),
      categories: Array.from(categories).sort(),
      channels: Array.from(channels).sort(),
      has2024And2025: has2024 && has2025,
    };
  }, [activeDataset.records]);

  const filteredRecords = useMemo(
    () => filterRecords(activeDataset.records, filters),
    [activeDataset.records, filters]
  );

  const kpis = useMemo(
    () => computeKpis(activeDataset.records, filteredRecords, filters),
    [activeDataset.records, filteredRecords, filters]
  );

  const hasActiveFilters =
    filters.datePreset !== 'all' ||
    filters.region !== 'All' ||
    filters.category !== 'All' ||
    filters.channel !== 'All';

  const resetFilters = () => {
    setFilters({
      datePreset: 'all',
      startDate: dateBounds.minDate,
      endDate: dateBounds.maxDate,
      region: 'All',
      category: 'All',
      channel: 'All',
    });
  };

  const handleActivateDataset = (id: string) => {
    setActiveDatasetId(id);
    setFilters({
      datePreset: 'all',
      startDate: '',
      endDate: '',
      region: 'All',
      category: 'All',
      channel: 'All',
    });
    setActiveView('overview');
  };

  const handleImportDataset = (dataset: SalesDataset) => {
    setCustomDatasets((prev) => [dataset, ...prev]);
    handleActivateDataset(dataset.id);
  };

  const handleDeleteDataset = (id: string) => {
    setCustomDatasets((prev) => prev.filter((d) => d.id !== id));
    if (activeDatasetId === id) {
      handleActivateDataset(BUILTIN_DATASET.id);
    }
  };

  const handleFilterChange = (next: SalesFilters) => {
    if (next.datePreset === 'custom' && (!next.startDate || !next.endDate)) {
      setFilters({
        ...next,
        startDate: next.startDate || dateBounds.minDate,
        endDate: next.endDate || dateBounds.maxDate,
      });
    } else {
      setFilters(next);
    }
  };

  const showFilterBar = activeView !== 'import';

  return (
    <div className="min-h-screen dark-ambient-canvas text-slate-100">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        activeDataset={activeDataset}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-60 flex flex-col min-h-screen">
        {/* Top Bar Contract: Breadcrumb on left, 1-2 clean actions on right */}
        <header className="sticky top-0 z-20 h-14 bg-[#0c121e]/90 backdrop-blur-md border-b border-slate-800/90 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 -ml-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 whitespace-nowrap">
              <span className="text-slate-400 hidden sm:inline">Ledgerline</span>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-display font-semibold text-slate-50 truncate tracking-wide">
                {VIEW_TITLES[activeView]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeView !== 'import' && (
              <button
                type="button"
                onClick={() => setActiveView('import')}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-700/90 bg-slate-900/80 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:border-slate-600 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                <span>Import CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-gradient-to-r from-teal-400 to-cyan-400 text-slate-950 text-xs font-semibold hover:from-teal-300 hover:to-cyan-300 transition-all shadow-sm shadow-teal-500/20 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Report</span>
            </button>
          </div>
        </header>

        {/* Shared Filter Bar */}
        {showFilterBar && (
          <FilterBar
            filters={filters}
            onChange={handleFilterChange}
            onReset={resetFilters}
            regions={filterOptions.regions}
            categories={filterOptions.categories}
            channels={filterOptions.channels}
            matchedCount={filteredRecords.length}
            totalCount={activeDataset.records.length}
            hasActiveFilters={hasActiveFilters}
            has2024And2025={filterOptions.has2024And2025}
          />
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeView === 'import' ? (
            <ImportDataView
              datasets={allDatasets}
              activeDatasetId={activeDataset.id}
              onActivateDataset={handleActivateDataset}
              onImportDataset={handleImportDataset}
              onDeleteDataset={handleDeleteDataset}
            />
          ) : filteredRecords.length === 0 ? (
            <EmptyFilteredState onReset={resetFilters} />
          ) : (
            <>
              {activeView === 'overview' && (
                <OverviewView
                  records={filteredRecords}
                  kpis={kpis}
                  onNavigate={setActiveView}
                  onFilterCategory={(category) => setFilters((prev) => ({ ...prev, category }))}
                  onFilterRegion={(region) => setFilters((prev) => ({ ...prev, region }))}
                />
              )}
              {activeView === 'trends' && <TrendsView records={filteredRecords} />}
              {activeView === 'products' && <ProductsView records={filteredRecords} />}
              {activeView === 'regions' && <RegionsView records={filteredRecords} />}
              {activeView === 'transactions' && <TransactionsView records={filteredRecords} />}
            </>
          )}
        </main>
      </div>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        records={filteredRecords}
        kpis={kpis}
        filters={filters}
        datasetName={activeDataset.name}
      />
    </div>
  );
}
