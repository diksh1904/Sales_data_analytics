import { useMemo, useState } from 'react';
import { ArrowUpDown, ChevronLeft, ChevronRight, Download, Search, X } from 'lucide-react';
import { SaleRecord } from '../../types/sales';
import { formatCurrencyExact, formatNumber, formatPercent } from '../../utils/analytics';
import { downloadRecordsCsv } from '../../utils/csv';

interface TransactionsViewProps {
  records: SaleRecord[];
}

type TxSortKey = 'date' | 'revenue' | 'profit' | 'quantity' | 'discountRate';

const PAGE_SIZE = 25;

export function TransactionsView({ records }: TransactionsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [sortKey, setSortKey] = useState<TxSortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<SaleRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.product.toLowerCase().includes(q) ||
        r.sku.toLowerCase().includes(q) ||
        r.region.toLowerCase().includes(q) ||
        r.store.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [records, search, statusFilter]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let diff = 0;
      if (sortKey === 'date') diff = a.date.localeCompare(b.date);
      else diff = a[sortKey] - b[sortKey];
      return sortDir === 'desc' ? -diff : diff;
    });
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (key: TxSortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
    setPage(1);
  };

  const handleStatusChange = (status: string) => {
    setStatusFilter(status);
    setPage(1);
  };

  const statusTextClass = (status: string) => {
    if (status === 'Returned') return 'text-rose-400 font-medium';
    if (status === 'Pending') return 'text-amber-400 font-medium';
    return 'text-emerald-400 font-medium';
  };

  const statusActiveTabClass = (st: string) => {
    if (st === 'Returned') return 'bg-rose-500/20 text-rose-300';
    if (st === 'Pending') return 'bg-amber-500/20 text-amber-300';
    if (st === 'Completed') return 'bg-emerald-500/20 text-emerald-300';
    return 'bg-teal-500/20 text-teal-300';
  };

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-slate-800 bg-[#0f1623] overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search order ID, product, SKU, store..."
                aria-label="Search transactions"
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-700/90 bg-slate-900 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg" role="group" aria-label="Order status filter">
              {['All', 'Completed', 'Returned', 'Pending'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleStatusChange(st)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    statusFilter === st
                      ? statusActiveTabClass(st)
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => downloadRecordsCsv('transactions-export.csv', sorted)}
            disabled={sorted.length === 0}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-slate-700 bg-slate-900 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>

        {/* High-density table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/60 text-xs font-medium text-slate-400">
                <th className="py-2.5 pl-5 pr-3 text-left font-medium">Order ID</th>
                <th className="py-2.5 px-3 text-left font-medium">
                  <button type="button" onClick={() => handleSort('date')} className={`inline-flex items-center gap-1 hover:text-slate-100 ${sortKey === 'date' ? 'text-teal-300' : ''}`}>
                    <span>Date</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-left font-medium">Product</th>
                <th className="py-2.5 px-3 text-left font-medium">Region</th>
                <th className="py-2.5 px-3 text-left font-medium">Channel</th>
                <th className="py-2.5 px-3 text-right font-medium">
                  <button type="button" onClick={() => handleSort('quantity')} className={`inline-flex items-center gap-1 hover:text-slate-100 ${sortKey === 'quantity' ? 'text-teal-300' : ''}`}>
                    <span>Qty</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right font-medium">
                  <button type="button" onClick={() => handleSort('discountRate')} className={`inline-flex items-center gap-1 hover:text-slate-100 ${sortKey === 'discountRate' ? 'text-teal-300' : ''}`}>
                    <span>Disc.</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right font-medium">
                  <button type="button" onClick={() => handleSort('revenue')} className={`inline-flex items-center gap-1 hover:text-slate-100 ${sortKey === 'revenue' ? 'text-teal-300' : ''}`}>
                    <span>Revenue</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right font-medium">
                  <button type="button" onClick={() => handleSort('profit')} className={`inline-flex items-center gap-1 hover:text-slate-100 ${sortKey === 'profit' ? 'text-teal-300' : ''}`}>
                    <span>Profit</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-2.5 pl-3 pr-5 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-sm text-slate-400">
                    No transactions match your search or status filter.
                  </td>
                </tr>
              ) : (
                pageRows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setSelected(row)}
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pl-5 pr-3 font-mono text-xs font-medium text-sky-300 whitespace-nowrap">
                      {row.id}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 whitespace-nowrap">{row.date}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-medium text-slate-100">{row.product}</span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">{row.region}</td>
                    <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">{row.channel}</td>
                    <td className="py-2.5 px-3 text-right text-slate-300">{row.quantity}</td>
                    <td className="py-2.5 px-3 text-right text-amber-300">
                      {row.discountRate > 0 ? formatPercent(row.discountRate * 100, 0) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-teal-300">
                      {formatCurrencyExact(row.revenue)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-indigo-300">
                      {formatCurrencyExact(row.profit)}
                    </td>
                    <td className={`py-2.5 pl-3 pr-5 text-xs whitespace-nowrap ${statusTextClass(row.status)}`}>
                      {row.status}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-slate-800 text-xs text-slate-400 tabular-nums">
          <span>
            {sorted.length === 0
              ? '0 orders'
              : `Showing ${formatNumber((safePage - 1) * PAGE_SIZE + 1)}–${formatNumber(
                  Math.min(safePage * PAGE_SIZE, sorted.length)
                )} of ${formatNumber(sorted.length)} orders`}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-medium text-slate-200">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Slide-over Transaction Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs" onClick={() => setSelected(null)}>
          <div
            className="w-full max-w-md bg-[#0f1623] h-full border-l border-slate-800 shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="tx-detail-title"
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-800">
              <div>
                <div className="text-xs font-mono text-sky-400">{selected.id}</div>
                <h2 id="tx-detail-title" className="text-lg font-semibold text-slate-50 mt-0.5">
                  {selected.product}
                </h2>
                <div className="text-xs text-slate-400 mt-1">
                  <span>{selected.date}</span>
                  <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
                  <span className={statusTextClass(selected.status)}>{selected.status}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close transaction details"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 text-sm">
              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-3">Financial Breakdown</h3>
                <dl className="space-y-2.5 tabular-nums">
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Unit Price × Qty</dt>
                    <dd className="text-slate-100">
                      {formatCurrencyExact(selected.unitPrice)} × {selected.quantity}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Gross Sales</dt>
                    <dd className="text-slate-100">{formatCurrencyExact(selected.grossSales)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">
                      Discount ({formatPercent(selected.discountRate * 100, 0)})
                    </dt>
                    <dd className="text-rose-400">−{formatCurrencyExact(selected.discountAmount)}</dd>
                  </div>
                  <div className="flex justify-between pt-2.5 border-t border-slate-800 font-semibold">
                    <dt className="text-slate-100">Net Revenue</dt>
                    <dd className="text-teal-300">{formatCurrencyExact(selected.revenue)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Cost of Goods (COGS)</dt>
                    <dd className="text-slate-300">{formatCurrencyExact(selected.cost)}</dd>
                  </div>
                  <div className="flex justify-between pt-2.5 border-t border-slate-800 font-semibold">
                    <dt className="text-slate-100">Gross Profit</dt>
                    <dd className="text-indigo-300">{formatCurrencyExact(selected.profit)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Realized Margin</dt>
                    <dd className="text-emerald-300">
                      {formatPercent(selected.revenue > 0 ? (selected.profit / selected.revenue) * 100 : 0)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="border-t border-slate-800 pt-5">
                <h3 className="text-xs font-semibold text-slate-400 mb-3">Order Metadata</h3>
                <dl className="space-y-2.5">
                  <div className="flex justify-between">
                    <dt className="text-slate-400">SKU</dt>
                    <dd className="font-mono text-xs text-slate-200">{selected.sku}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Category</dt>
                    <dd className="text-slate-100">{selected.category}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Region</dt>
                    <dd className="text-slate-100">{selected.region}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Store / Desk</dt>
                    <dd className="text-slate-100">{selected.store}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Channel</dt>
                    <dd className="text-slate-100">{selected.channel}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Customer Segment</dt>
                    <dd className="text-slate-100">{selected.customerSegment}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Payment Method</dt>
                    <dd className="text-slate-100">{selected.paymentMethod}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
