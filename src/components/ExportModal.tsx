import { Download, FileJson, FileSpreadsheet, Printer, X } from 'lucide-react';
import { KpiMetrics, SaleRecord, SalesFilters } from '../types/sales';
import {
  computeCategoryBreakdown,
  computeRegionBreakdown,
  formatNumber,
} from '../utils/analytics';
import { downloadCsvFile, downloadJsonFile, downloadRecordsCsv } from '../utils/csv';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  records: SaleRecord[];
  kpis: KpiMetrics;
  filters: SalesFilters;
  datasetName: string;
}

export function ExportModal({
  open,
  onClose,
  records,
  kpis,
  filters,
  datasetName,
}: ExportModalProps) {
  if (!open) return null;

  const slug = datasetName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'retail-sales';

  const handleDownloadTransactions = () => {
    downloadRecordsCsv(`${slug}-filtered-transactions.csv`, records);
    onClose();
  };

  const handleDownloadSummaryCsv = () => {
    const categories = computeCategoryBreakdown(records);
    const regions = computeRegionBreakdown(records);

    const headers = ['Dimension', 'Segment', 'Net Revenue (INR)', 'Gross Profit (INR)', 'Margin %', 'Share %', 'Orders', 'Units'];
    const rows: Array<Array<string | number>> = [
      ...categories.map((c) => [
        'Category',
        c.category,
        c.revenue.toFixed(2),
        c.profit.toFixed(2),
        c.marginPct.toFixed(1),
        c.sharePct.toFixed(1),
        c.orders,
        c.units,
      ]),
      ...regions.map((r) => [
        'Region',
        r.region,
        r.revenue.toFixed(2),
        r.profit.toFixed(2),
        r.marginPct.toFixed(1),
        r.sharePct.toFixed(1),
        r.orders,
        r.units,
      ]),
    ];

    downloadCsvFile(`${slug}-summary-report.csv`, headers, rows);
    onClose();
  };

  const handleDownloadJson = () => {
    downloadJsonFile(`${slug}-analytics-snapshot.json`, {
      dataset: datasetName,
      currency: 'INR',
      exportedAt: new Date().toISOString(),
      filters,
      kpis,
      categories: computeCategoryBreakdown(records),
      regions: computeRegionBreakdown(records),
    });
    onClose();
  };

  const handlePrint = () => {
    onClose();
    setTimeout(() => window.print(), 120);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-md rounded-xl bg-[#0f1623] border border-slate-700/90 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-slate-50">
              Export Sales Report
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {formatNumber(records.length)} filtered orders included
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-2">
          <button
            type="button"
            onClick={handleDownloadTransactions}
            disabled={records.length === 0}
            className="w-full flex items-center justify-between px-4 py-3 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-800/80 hover:border-slate-700 transition-colors text-left disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-5 w-5 text-teal-400 shrink-0" />
              <div>
                <div className="text-sm font-medium text-slate-100">Filtered Transactions (CSV)</div>
                <div className="text-xs text-slate-400">Order-level ledger matching active filters</div>
              </div>
            </div>
            <Download className="h-4 w-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={handleDownloadSummaryCsv}
            disabled={records.length === 0}
            className="w-full flex items-center justify-between px-4 py-3 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-800/80 hover:border-slate-700 transition-colors text-left disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-5 w-5 text-sky-400 shrink-0" />
              <div>
                <div className="text-sm font-medium text-slate-100">Category &amp; Region Summary (CSV)</div>
                <div className="text-xs text-slate-400">Revenue, profit, margin, and share rollups</div>
              </div>
            </div>
            <Download className="h-4 w-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            disabled={records.length === 0}
            className="w-full flex items-center justify-between px-4 py-3 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-800/80 hover:border-slate-700 transition-colors text-left disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-3">
              <FileJson className="h-5 w-5 text-indigo-400 shrink-0" />
              <div>
                <div className="text-sm font-medium text-slate-100">Analytics Snapshot (JSON)</div>
                <div className="text-xs text-slate-400">KPIs, filter state, and segment aggregations</div>
              </div>
            </div>
            <Download className="h-4 w-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="w-full flex items-center justify-between px-4 py-3 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-800/80 hover:border-slate-700 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <Printer className="h-5 w-5 text-amber-400 shrink-0" />
              <div>
                <div className="text-sm font-medium text-slate-100">Print / Save as PDF</div>
                <div className="text-xs text-slate-400">Formatted printable layout of the current view</div>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
