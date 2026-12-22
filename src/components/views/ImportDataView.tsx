import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import { Check, Download, FileSpreadsheet, Trash2, UploadCloud } from 'lucide-react';
import { CsvColumnMapping, SalesDataset } from '../../types/sales';
import { formatNumber } from '../../utils/analytics';
import {
  detectColumnMapping,
  downloadSampleCsvTemplate,
  mapRowsToSaleRecords,
  parseCsvText,
} from '../../utils/csv';

interface ImportDataViewProps {
  datasets: SalesDataset[];
  activeDatasetId: string;
  onActivateDataset: (id: string) => void;
  onImportDataset: (dataset: SalesDataset) => void;
  onDeleteDataset: (id: string) => void;
}

const MAPPING_FIELDS: Array<{ key: keyof CsvColumnMapping; label: string; required?: boolean }> = [
  { key: 'date', label: 'Order Date', required: true },
  { key: 'revenue', label: 'Net Revenue / Total', required: true },
  { key: 'unitPrice', label: 'Unit Price (alt. to Revenue)' },
  { key: 'quantity', label: 'Quantity / Units' },
  { key: 'product', label: 'Product Name' },
  { key: 'category', label: 'Category' },
  { key: 'region', label: 'Region' },
  { key: 'channel', label: 'Sales Channel' },
  { key: 'store', label: 'Store / Branch' },
  { key: 'unitCost', label: 'Unit Cost (COGS)' },
  { key: 'profit', label: 'Gross Profit' },
  { key: 'discountRate', label: 'Discount Rate' },
  { key: 'status', label: 'Order Status' },
  { key: 'orderId', label: 'Order ID' },
  { key: 'sku', label: 'SKU' },
];

export function ImportDataView({
  datasets,
  activeDatasetId,
  onActivateDataset,
  onImportDataset,
  onDeleteDataset,
}: ImportDataViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingName, setPendingName] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<CsvColumnMapping | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleFile = (file: File) => {
    setError(null);
    setNotice(null);
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please select a valid .csv file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const parsed = parseCsvText(text);
      if (parsed.headers.length < 2 || parsed.rows.length === 0) {
        setError('Could not read header and data rows from that CSV file.');
        return;
      }
      setPendingName(file.name.replace(/\.csv$/i, ''));
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      setMapping(detectColumnMapping(parsed.headers));
    };
    reader.onerror = () => setError('Failed to read the selected file.');
    reader.readAsText(file);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const onFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    if (!mapping) return;
    setError(null);

    if (!mapping.date) {
      setError('Map an Order Date column before importing.');
      return;
    }
    if (!mapping.revenue && !mapping.unitPrice) {
      setError('Map either Net Revenue / Total or Unit Price before importing.');
      return;
    }

    const { records, skippedRows } = mapRowsToSaleRecords(headers, rows, mapping);
    if (records.length === 0) {
      setError('Zero valid rows were parsed. Verify your Date and Revenue/Price columns.');
      return;
    }

    const newDataset: SalesDataset = {
      id: `csv-${Date.now()}`,
      name: pendingName.trim() || 'Imported Sales Dataset',
      description: `Uploaded CSV containing ${formatNumber(records.length)} sales transactions.`,
      source: 'csv',
      importedAt: new Date().toISOString().slice(0, 10),
      records,
    };

    onImportDataset(newDataset);
    setHeaders([]);
    setRows([]);
    setMapping(null);
    setPendingName('');
    setNotice(
      `Imported ${formatNumber(records.length)} rows${skippedRows > 0 ? ` (${skippedRows} skipped)` : ''} and activated as the current dataset.`
    );
  };

  const handleCancelStaging = () => {
    setHeaders([]);
    setRows([]);
    setMapping(null);
    setPendingName('');
    setError(null);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Upload Dropzone */}
      <section className="rounded-xl border border-slate-800 bg-[#0f1623] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-50">Import Retail Sales CSV</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Analyze your own sales export locally in your browser. Supports ₹, Rs, INR, and plain numeric amounts.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadSampleCsvTemplate}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-slate-700 bg-slate-900 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
            <span>Download Sample Template</span>
          </button>
        </div>

        {!mapping ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`rounded-xl border border-dashed px-6 py-12 text-center cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
              dragging
                ? 'border-teal-400 bg-teal-500/10'
                : 'border-slate-700 bg-slate-900/50 hover:bg-slate-800/50 hover:border-teal-500/60'
            }`}
          >
            <UploadCloud className="h-9 w-9 text-teal-400 mx-auto mb-3" aria-hidden="true" />
            <div className="text-sm font-medium text-slate-100">
              Drop a CSV file here, or click to browse
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Supports standard retail columns (Date, Product, Category, Region, Quantity, Price / Revenue, Cost)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={onFileInput}
              className="hidden"
            />
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="h-5 w-5 text-teal-400 shrink-0" />
                <div>
                  <input
                    type="text"
                    value={pendingName}
                    onChange={(e) => setPendingName(e.target.value)}
                    aria-label="Dataset name"
                    className="text-sm font-semibold text-slate-50 border-b border-slate-700 focus:border-teal-400 focus:outline-none pb-0.5 bg-transparent"
                  />
                  <div className="text-xs text-slate-400 tabular-nums mt-0.5">
                    {formatNumber(rows.length)} rows detected · {headers.length} columns
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelStaging}
                  className="h-9 px-3.5 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  className="h-9 px-4 rounded-lg bg-gradient-to-r from-teal-400 to-cyan-400 text-slate-950 text-xs font-semibold hover:from-teal-300 hover:to-cyan-300 whitespace-nowrap"
                >
                  Import &amp; Analyze
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-300 mb-3">Map CSV Columns</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {MAPPING_FIELDS.map(({ key, label, required }) => (
                  <label key={key} className="block space-y-1">
                    <span className="text-xs text-slate-400">
                      {label}
                      {required && <span className="text-rose-400 ml-0.5">*</span>}
                    </span>
                    <select
                      value={mapping[key]}
                      onChange={(e) => setMapping({ ...mapping, [key]: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-700 bg-slate-900 text-xs text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
                    >
                      <option value="">— Skip / Default —</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-300 mb-2">Preview (first 5 rows)</h3>
              <div className="overflow-x-auto rounded-lg border border-slate-800">
                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="bg-slate-900/70 border-b border-slate-800 text-slate-400">
                      {headers.slice(0, 8).map((h) => (
                        <th key={h} className="py-2 px-3 text-left font-medium whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {rows.slice(0, 5).map((r, idx) => (
                      <tr key={idx}>
                        {headers.slice(0, 8).map((h, ci) => (
                          <td key={`${idx}-${h}`} className="py-2 px-3 text-slate-300 whitespace-nowrap max-w-[160px] truncate">
                            {r[ci] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-950/50 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-950/50 px-4 py-2.5 text-xs text-emerald-300">
            {notice}
          </div>
        )}
      </section>

      {/* Available Datasets */}
      <section className="rounded-xl border border-slate-800 bg-[#0f1623] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800">
          <h2 className="text-base font-semibold text-slate-50">Available Datasets</h2>
          <p className="text-xs text-slate-400 mt-0.5">Switch between the built-in retail dataset and your uploaded CSV files</p>
        </div>

        <div className="divide-y divide-slate-800/70">
          {datasets.map((ds) => {
            const isActive = ds.id === activeDatasetId;
            return (
              <div
                key={ds.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-slate-800/40 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-100 truncate">{ds.name}</span>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-400 whitespace-nowrap">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{ds.description}</p>
                  <div className="text-xs text-slate-500 mt-1 tabular-nums">
                    <span>{formatNumber(ds.records.length)} transactions</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{ds.source === 'builtin' ? 'Built-in INR sample' : `Imported ${ds.importedAt}`}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => onActivateDataset(ds.id)}
                      className="h-8 px-3 rounded-lg border border-slate-700 bg-slate-900 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      Use Dataset
                    </button>
                  )}
                  {ds.source === 'csv' && (
                    <button
                      type="button"
                      onClick={() => onDeleteDataset(ds.id)}
                      aria-label={`Delete ${ds.name}`}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 hover:bg-rose-950/50 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
