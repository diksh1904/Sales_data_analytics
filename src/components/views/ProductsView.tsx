import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { ArrowUpDown, Search } from 'lucide-react';
import { SaleRecord } from '../../types/sales';
import {
  computeDiscountTiers,
  computeProductBreakdown,
  formatCurrency,
  formatNumber,
  formatPercent,
} from '../../utils/analytics';
import { ChartTooltipShell } from '../ChartTooltip';

interface ProductsViewProps {
  records: SaleRecord[];
}

type SortKey = 'revenue' | 'profit' | 'marginPct' | 'units' | 'avgPrice' | 'avgDiscountPct' | 'returnRatePct';

const CATEGORY_COLORS = ['#2dd4bf', '#38bdf8', '#a78bfa', '#fbbf24', '#fb7185', '#4ade80'];
const DISCOUNT_BAR_COLORS = ['#2dd4bf', '#38bdf8', '#fbbf24', '#fb7185'];

export function ProductsView({ records }: ProductsViewProps) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('revenue');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const allProducts = useMemo(() => computeProductBreakdown(records), [records]);
  const discountTiers = useMemo(() => computeDiscountTiers(records), [records]);

  const categories = useMemo(
    () => Array.from(new Set(allProducts.map((p) => p.category))).sort(),
    [allProducts]
  );

  const colorMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((cat, i) => {
      map[cat] = CATEGORY_COLORS[i % CATEGORY_COLORS.length];
    });
    return map;
  }, [categories]);

  const scatterSeries = useMemo(
    () =>
      categories.map((category) => ({
        category,
        color: colorMap[category],
        data: allProducts.filter((p) => p.category === category),
      })),
    [categories, allProducts, colorMap]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? allProducts.filter(
          (p) =>
            p.product.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
        )
      : allProducts;

    return [...list].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortDir === 'desc' ? -diff : diff;
    });
  }, [allProducts, search, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const renderSortHeader = (label: string, key: SortKey, align = 'right') => (
    <th className={`py-2.5 px-3 font-medium ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <button
        type="button"
        onClick={() => handleSort(key)}
        className={`inline-flex items-center gap-1 hover:text-slate-100 transition-colors whitespace-nowrap ${
          sortKey === key ? 'text-teal-300' : 'text-slate-400'
        }`}
      >
        <span>{label}</span>
        <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
      </button>
    </th>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Margin vs Revenue Scatter Plot */}
        <section className="xl:col-span-7 rounded-xl border border-slate-800 bg-[#0f1623] p-5 sm:p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-50">Revenue vs. Gross Margin by SKU</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Bubble size reflects units sold; top-right SKUs combine strong volume and margin
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  type="number"
                  dataKey="revenue"
                  name="Net Revenue"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={{ stroke: '#1e293b' }}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(Number(v), true)}
                />
                <YAxis
                  type="number"
                  dataKey="marginPct"
                  name="Gross Margin"
                  unit="%"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <ZAxis type="number" dataKey="units" range={[70, 440]} name="Units" />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3', stroke: '#475569' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <ChartTooltipShell active={active} label={p.product}>
                        <div className="text-[11px] text-slate-400 mb-1">{p.sku} · {p.category}</div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Revenue</span>
                          <span className="font-medium text-teal-300">{formatCurrency(p.revenue)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Gross Margin</span>
                          <span className="font-medium text-indigo-300">{formatPercent(p.marginPct)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Units Sold</span>
                          <span className="font-medium text-sky-300">{formatNumber(p.units)}</span>
                        </div>
                      </ChartTooltipShell>
                    );
                  }}
                />
                {scatterSeries.map((s) => (
                  <Scatter key={s.category} name={s.category} data={s.data} fill={s.color} fillOpacity={0.88} />
                ))}
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs text-slate-300">
            {scatterSeries.map((s) => (
              <span key={s.category} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2.5 w-2.5 rounded-full inline-block" style={{ backgroundColor: s.color }} aria-hidden="true" />
                {s.category}
              </span>
            ))}
          </div>
        </section>

        {/* Discount Tier Impact */}
        <section className="xl:col-span-5 rounded-xl border border-slate-800 bg-[#0f1623] p-5 sm:p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-50">Discount Impact on Margin</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Realized gross margin % and order volume across promotional discount tiers
            </p>
          </div>

          <div className="h-60 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={discountTiers} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                <XAxis
                  dataKey="tier"
                  tick={{ fontSize: 10.5, fill: '#94a3b8' }}
                  axisLine={{ stroke: '#1e293b' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                  width={40}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const t = payload[0].payload;
                    return (
                      <ChartTooltipShell active={active} label={String(label)}>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Gross Margin</span>
                          <span className="font-medium text-teal-300">{formatPercent(t.marginPct)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Net Revenue</span>
                          <span className="font-medium text-slate-100">{formatCurrency(t.revenue)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Orders</span>
                          <span className="font-medium text-sky-300">{formatNumber(t.orders)}</span>
                        </div>
                      </ChartTooltipShell>
                    );
                  }}
                />
                <Bar dataKey="marginPct" radius={[4, 4, 0, 0]} maxBarSize={44} name="Gross Margin %">
                  {discountTiers.map((entry, idx) => (
                    <Cell key={entry.tier} fill={DISCOUNT_BAR_COLORS[idx % DISCOUNT_BAR_COLORS.length]} fillOpacity={0.9} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 grid grid-cols-2 gap-x-4 gap-y-2 text-xs tabular-nums">
            {discountTiers.map((t, idx) => (
              <div key={t.tier} className="flex items-center justify-between gap-2">
                <span className="text-slate-400 truncate">{t.tier.split(' ')[0]}</span>
                <span className="font-medium whitespace-nowrap" style={{ color: DISCOUNT_BAR_COLORS[idx % DISCOUNT_BAR_COLORS.length] }}>
                  {formatNumber(t.orders)} · {formatPercent(t.marginPct)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Full SKU Performance Table */}
      <section className="rounded-xl border border-slate-800 bg-[#0f1623] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-50">SKU Performance Ledger</h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {filteredProducts.length} products ranked by selected metric
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU, product, category..."
              aria-label="Search products"
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-700/90 bg-slate-900 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/60 text-xs font-medium text-slate-400">
                <th className="py-2.5 pl-5 pr-3 text-left font-medium">Product</th>
                <th className="py-2.5 px-3 text-left font-medium">SKU</th>
                <th className="py-2.5 px-3 text-left font-medium">Category</th>
                {renderSortHeader('Units', 'units')}
                {renderSortHeader('Avg. Price', 'avgPrice')}
                {renderSortHeader('Revenue', 'revenue')}
                {renderSortHeader('Profit', 'profit')}
                {renderSortHeader('Margin', 'marginPct')}
                {renderSortHeader('Avg. Disc.', 'avgDiscountPct')}
                <th className="py-2.5 pl-3 pr-5 text-right font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('returnRatePct')}
                    className={`inline-flex items-center gap-1 hover:text-slate-100 whitespace-nowrap ${
                      sortKey === 'returnRatePct' ? 'text-teal-300' : 'text-slate-400'
                    }`}
                  >
                    <span>Returns</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-sm text-slate-400">
                    No products match &ldquo;{search}&rdquo;.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => (
                  <tr key={p.sku} className="hover:bg-slate-800/45 transition-colors">
                    <td className="py-2.5 pl-5 pr-3 font-medium text-slate-100 whitespace-nowrap">{p.product}</td>
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-400 whitespace-nowrap">{p.sku}</td>
                    <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">{p.category}</td>
                    <td className="py-2.5 px-3 text-right text-slate-300">{formatNumber(p.units)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-300">{formatCurrency(p.avgPrice)}</td>
                    <td className="py-2.5 px-3 text-right font-medium text-teal-300">{formatCurrency(p.revenue)}</td>
                    <td className="py-2.5 px-3 text-right text-indigo-300">{formatCurrency(p.profit)}</td>
                    <td className="py-2.5 px-3 text-right font-medium text-emerald-300">{formatPercent(p.marginPct)}</td>
                    <td className="py-2.5 px-3 text-right text-amber-300">{formatPercent(p.avgDiscountPct)}</td>
                    <td className={`py-2.5 pl-3 pr-5 text-right ${p.returnRatePct >= 9 ? 'text-rose-400 font-medium' : 'text-slate-400'}`}>
                      {formatPercent(p.returnRatePct)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
