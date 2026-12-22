import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowRight, ArrowUpRight, IndianRupee, RotateCcw, ShoppingBag, TrendingUp } from 'lucide-react';
import { KpiMetrics, SaleRecord, ViewId } from '../../types/sales';
import {
  computeCategoryBreakdown,
  computeChannelBreakdown,
  computeProductBreakdown,
  computeRegionBreakdown,
  computeTimeSeries,
  formatCurrency,
  formatNumber,
  formatPercent,
} from '../../utils/analytics';
import { ChartTooltipShell } from '../ChartTooltip';

interface OverviewViewProps {
  records: SaleRecord[];
  kpis: KpiMetrics;
  onNavigate: (view: ViewId) => void;
  onFilterCategory: (category: string) => void;
  onFilterRegion: (region: string) => void;
}

const CHANNEL_GRADIENTS = [
  'from-teal-400 to-emerald-400',
  'from-sky-400 to-cyan-400',
  'from-violet-400 to-indigo-400',
  'from-amber-400 to-orange-400',
];

const CHANNEL_TEXT_COLORS = [
  'text-teal-300',
  'text-sky-300',
  'text-violet-300',
  'text-amber-300',
];

export function OverviewView({
  records,
  kpis,
  onNavigate,
  onFilterCategory,
  onFilterRegion,
}: OverviewViewProps) {
  const [granularity, setGranularity] = useState<'monthly' | 'quarterly'>('monthly');

  const timeSeries = useMemo(() => computeTimeSeries(records, granularity), [records, granularity]);
  const categories = useMemo(() => computeCategoryBreakdown(records), [records]);
  const channels = useMemo(() => computeChannelBreakdown(records), [records]);
  const regions = useMemo(() => computeRegionBreakdown(records), [records]);
  const topProducts = useMemo(() => computeProductBreakdown(records).slice(0, 8), [records]);

  const renderDelta = (val: number | null, isPercentagePoints = false, invertGood = false) => {
    if (val === null) return <span className="text-slate-500">No prior data</span>;
    const isPositive = val >= 0;
    const isGood = invertGood ? !isPositive : isPositive;
    const formatted = isPercentagePoints
      ? `${val >= 0 ? '+' : ''}${val.toFixed(1)} pts`
      : `${val >= 0 ? '+' : ''}${val.toFixed(1)}%`;

    return (
      <span className={`inline-flex items-center gap-0.5 font-medium tabular-nums ${isGood ? 'text-emerald-400' : 'text-rose-400'}`}>
        {isPositive ? (
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {formatted}
        <span className="text-slate-400 font-normal ml-1">{kpis.comparisonLabel}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* 4-column flat hairline KPI strip */}
      <section aria-label="Key performance metrics" className="rounded-xl border border-slate-800 bg-[#0f1623] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800">
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">Net Revenue</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/12 text-teal-400 shrink-0">
              <IndianRupee className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-50 tabular-nums">
            {formatCurrency(kpis.netRevenue)}
          </div>
          <div className="mt-2 text-xs">{renderDelta(kpis.revenueDeltaPct)}</div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">Gross Profit</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/12 text-indigo-400 shrink-0">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-50 tabular-nums">
            {formatCurrency(kpis.grossProfit)}
          </div>
          <div className="mt-2 text-xs text-slate-400 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="font-medium text-indigo-300">{formatPercent(kpis.grossMarginPct)} margin</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            {renderDelta(kpis.profitDeltaPct)}
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">Total Orders</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/12 text-sky-400 shrink-0">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-50 tabular-nums">
            {formatNumber(kpis.totalOrders)}
          </div>
          <div className="mt-2 text-xs text-slate-400 tabular-nums">
            <span className="font-medium text-sky-300">{formatCurrency(kpis.avgOrderValue)} AOV</span>
            <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
            <span>{formatNumber(kpis.unitsSold)} units</span>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">Return Rate</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/12 text-rose-400 shrink-0">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-50 tabular-nums">
            {formatPercent(kpis.returnRatePct)}
          </div>
          <div className="mt-2 text-xs text-slate-400 tabular-nums">
            <span className="text-rose-300">{formatNumber(kpis.returnedOrders)} returned</span>
            <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
            <span className="text-amber-300">{formatPercent(kpis.avgDiscountPct)} avg disc.</span>
          </div>
        </div>
      </section>

      {/* Primary chart row: Revenue & Profit Trend + Channel Mix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-8 rounded-xl border border-slate-800 bg-[#0f1623] p-5 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-50">Revenue &amp; Gross Profit</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Net sales after discounts and returns, overlaid with gross profit
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg shrink-0" role="group" aria-label="Time granularity">
              <button
                type="button"
                onClick={() => setGranularity('monthly')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  granularity === 'monthly'
                    ? 'bg-teal-500/20 text-teal-300'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setGranularity('quarterly')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  granularity === 'quarterly'
                    ? 'bg-teal-500/20 text-teal-300'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                Quarterly
              </button>
            </div>
          </div>

          <div className="h-72 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={timeSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2dd4bf" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#0f766e" stopOpacity={0.55} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={{ stroke: '#1e293b' }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(Number(v), true)}
                  width={64}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const point = payload[0].payload;
                    return (
                      <ChartTooltipShell active={active} label={String(label)}>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Net Revenue</span>
                          <span className="font-medium text-teal-300">{formatCurrency(point.revenue)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Gross Profit</span>
                          <span className="font-medium text-indigo-300">{formatCurrency(point.profit)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Gross Margin</span>
                          <span className="font-medium text-slate-200">{formatPercent(point.marginPct)}</span>
                        </div>
                        <div className="flex justify-between gap-6 pt-1 border-t border-slate-800">
                          <span className="text-slate-400">Orders</span>
                          <span className="font-medium text-sky-300">{formatNumber(point.orders)}</span>
                        </div>
                      </ChartTooltipShell>
                    );
                  }}
                />
                <Bar dataKey="revenue" fill="url(#revBarGrad)" radius={[4, 4, 0, 0]} maxBarSize={36} name="Net Revenue" />
                <Line
                  type="monotone"
                  dataKey="profit"
                  stroke="#818cf8"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#818cf8', stroke: '#0f1623', strokeWidth: 1.5 }}
                  activeDot={{ r: 5, fill: '#a5b4fc' }}
                  name="Gross Profit"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center gap-5 mt-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-teal-400 inline-block" aria-hidden="true" />
              Net Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-indigo-400 inline-block" aria-hidden="true" />
              Gross Profit
            </span>
          </div>
        </section>

        <section className="xl:col-span-4 rounded-xl border border-slate-800 bg-[#0f1623] p-5 sm:p-6 flex flex-col">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-50">Sales by Channel</h2>
            <p className="text-xs text-slate-400 mt-0.5">Distribution of net revenue across channels</p>
          </div>

          <div className="space-y-5 flex-1">
            {channels.map((ch, idx) => (
              <div key={ch.channel} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-slate-100">{ch.channel}</span>
                  <span className={`text-sm font-semibold tabular-nums ${CHANNEL_TEXT_COLORS[idx % CHANNEL_TEXT_COLORS.length]}`}>
                    {formatCurrency(ch.revenue)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${CHANNEL_GRADIENTS[idx % CHANNEL_GRADIENTS.length]}`}
                    style={{ width: `${Math.min(100, Math.max(3, ch.sharePct))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
                  <span>
                    {formatPercent(ch.sharePct)} share
                    <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
                    {formatNumber(ch.orders)} orders
                  </span>
                  <span className="text-slate-300">{formatPercent(ch.marginPct)} margin</span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 mt-5 border-t border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-400">Avg. Order Value across channels</span>
            <span className="font-semibold text-amber-300 tabular-nums">{formatCurrency(kpis.avgOrderValue)}</span>
          </div>
        </section>
      </div>

      {/* Secondary chart row: Category Breakdown + Regional Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="rounded-xl border border-slate-800 bg-[#0f1623] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-50">Category Performance</h2>
              <p className="text-xs text-slate-400 mt-0.5">Click a category row to filter the dashboard</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-400 hover:text-teal-300 whitespace-nowrap shrink-0"
            >
              <span>View SKUs</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                  <th className="py-2.5 text-left font-medium">Category</th>
                  <th className="py-2.5 text-right font-medium">Revenue</th>
                  <th className="py-2.5 text-right font-medium">Share</th>
                  <th className="py-2.5 text-right font-medium">Margin</th>
                  <th className="py-2.5 text-right font-medium">Orders</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 tabular-nums">
                {categories.map((cat) => (
                  <tr
                    key={cat.category}
                    onClick={() => onFilterCategory(cat.category)}
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pr-3 font-medium text-slate-100">{cat.category}</td>
                    <td className="py-2.5 px-2 text-right font-medium text-teal-300">{formatCurrency(cat.revenue)}</td>
                    <td className="py-2.5 px-2 text-right text-slate-300">{formatPercent(cat.sharePct)}</td>
                    <td className="py-2.5 px-2 text-right text-indigo-300">{formatPercent(cat.marginPct)}</td>
                    <td className="py-2.5 pl-2 text-right text-slate-400">{formatNumber(cat.orders)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0f1623] p-5 sm:p-6 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-50">Revenue by Region</h2>
              <p className="text-xs text-slate-400 mt-0.5">Net revenue and gross profit across sales territories</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('regions')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap shrink-0"
            >
              <span>All Stores</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="h-56 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={regions}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                onClick={(state) => {
                  if (state?.activeLabel) onFilterRegion(String(state.activeLabel));
                }}
              >
                <defs>
                  <linearGradient id="regRevGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.8} />
                    <stop offset="100%" stopColor="#2dd4bf" stopOpacity={1} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#1e293b" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={{ stroke: '#1e293b' }}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(Number(v), true)}
                />
                <YAxis
                  type="category"
                  dataKey="region"
                  tick={{ fontSize: 12, fill: '#e2e8f0' }}
                  axisLine={false}
                  tickLine={false}
                  width={76}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload;
                    return (
                      <ChartTooltipShell active={active} label={String(label)}>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Revenue</span>
                          <span className="font-medium text-teal-300">{formatCurrency(row.revenue)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Profit</span>
                          <span className="font-medium text-indigo-300">{formatCurrency(row.profit)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Share</span>
                          <span className="font-medium text-slate-200">{formatPercent(row.sharePct)}</span>
                        </div>
                      </ChartTooltipShell>
                    );
                  }}
                />
                <Bar dataKey="revenue" fill="url(#regRevGrad)" radius={[0, 4, 4, 0]} barSize={15} name="Revenue" className="cursor-pointer" />
                <Bar dataKey="profit" fill="#818cf8" radius={[0, 4, 4, 0]} barSize={10} name="Profit" className="cursor-pointer" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Top Selling Products table */}
      <section className="rounded-xl border border-slate-800 bg-[#0f1623] overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-50">Top Selling Products</h2>
            <p className="text-xs text-slate-400 mt-0.5">Highest net revenue SKUs within the active selection</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="inline-flex items-center gap-1 text-xs font-medium text-violet-400 hover:text-violet-300 whitespace-nowrap shrink-0"
          >
            <span>Explore Catalog</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/60 text-xs font-medium text-slate-400">
                <th className="py-2.5 pl-5 pr-3 text-left font-medium">Product</th>
                <th className="py-2.5 px-3 text-left font-medium">SKU</th>
                <th className="py-2.5 px-3 text-left font-medium">Category</th>
                <th className="py-2.5 px-3 text-right font-medium">Units</th>
                <th className="py-2.5 px-3 text-right font-medium">Avg. Price</th>
                <th className="py-2.5 px-3 text-right font-medium">Net Revenue</th>
                <th className="py-2.5 px-3 text-right font-medium">Gross Profit</th>
                <th className="py-2.5 pl-3 pr-5 text-right font-medium">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {topProducts.map((p) => (
                <tr key={p.sku} className="hover:bg-slate-800/45 transition-colors">
                  <td className="py-2.5 pl-5 pr-3 font-medium text-slate-100 whitespace-nowrap">{p.product}</td>
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-400 whitespace-nowrap">{p.sku}</td>
                  <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">{p.category}</td>
                  <td className="py-2.5 px-3 text-right text-slate-300">{formatNumber(p.units)}</td>
                  <td className="py-2.5 px-3 text-right text-slate-300">{formatCurrency(p.avgPrice)}</td>
                  <td className="py-2.5 px-3 text-right font-medium text-teal-300">{formatCurrency(p.revenue)}</td>
                  <td className="py-2.5 px-3 text-right text-indigo-300">{formatCurrency(p.profit)}</td>
                  <td className="py-2.5 pl-3 pr-5 text-right font-medium text-emerald-300">{formatPercent(p.marginPct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
