import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SaleRecord } from '../../types/sales';
import {
  MONTH_NAMES,
  computeSeasonalityMatrix,
  computeStatisticalInsights,
  computeTimeSeries,
  computeYoyComparison,
  formatCurrency,
  formatNumber,
  formatPercent,
} from '../../utils/analytics';
import { ChartTooltipShell } from '../ChartTooltip';

interface TrendsViewProps {
  records: SaleRecord[];
}

const INSIGHT_VALUE_COLORS = [
  'text-teal-300',
  'text-sky-300',
  'text-violet-300',
  'text-amber-300',
];

export function TrendsView({ records }: TrendsViewProps) {
  const monthlySeries = useMemo(() => computeTimeSeries(records, 'monthly'), [records]);
  const yoyData = useMemo(() => computeYoyComparison(records), [records]);
  const seasonality = useMemo(() => computeSeasonalityMatrix(records), [records]);
  const insights = useMemo(() => computeStatisticalInsights(records), [records]);

  const hasBothYears = yoyData.some((d) => d.y2024Revenue > 0) && yoyData.some((d) => d.y2025Revenue > 0);

  const cellLookup = useMemo(() => {
    const map = new Map<string, { revenue: number; orders: number }>();
    for (const c of seasonality.cells) {
      map.set(`${c.category}::${c.monthIndex}`, { revenue: c.revenue, orders: c.orders });
    }
    return map;
  }, [seasonality]);

  const getHeatBackground = (value: number, max: number) => {
    if (max <= 0 || value <= 0) return { backgroundColor: '#111927', color: '#475569' };
    const ratio = value / max;
    if (ratio >= 0.78) return { backgroundColor: '#2dd4bf', color: '#042f2e' };
    if (ratio >= 0.56) return { backgroundColor: '#0d9488', color: '#f0fdfa' };
    if (ratio >= 0.36) return { backgroundColor: '#115e59', color: '#ccfbf1' };
    if (ratio >= 0.18) return { backgroundColor: '#164e63', color: '#cffafe' };
    return { backgroundColor: '#17253a', color: '#94a3b8' };
  };

  return (
    <div className="space-y-6">
      {/* Live Statistical Observations strip */}
      {insights.length > 0 && (
        <section aria-label="Key statistical findings" className="rounded-xl border border-slate-800 bg-[#0f1623] grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-800">
          {insights.map((item, idx) => (
            <div key={item.label} className="p-5">
              <div className="text-xs font-medium text-slate-400">{item.label}</div>
              <div className={`mt-1.5 font-display text-xl font-bold tabular-nums ${INSIGHT_VALUE_COLORS[idx % INSIGHT_VALUE_COLORS.length]}`}>
                {item.value}
              </div>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </section>
      )}

      {/* Year-over-Year Monthly Revenue Comparison */}
      <section className="rounded-xl border border-slate-800 bg-[#0f1623] p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-slate-50">
            {hasBothYears ? 'Year-over-Year Monthly Revenue (2024 vs. 2025)' : 'Monthly Net Revenue Trajectory'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {hasBothYears
              ? 'Seasonal curve comparing calendar-year monthly net revenue across active filters'
              : 'Net revenue progression across each active calendar month'}
          </p>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {hasBothYears ? (
              <LineChart data={yoyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={{ stroke: '#1e293b' }} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(Number(v), true)}
                  width={64}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <ChartTooltipShell active={active} label={String(label)}>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">2025 Revenue</span>
                          <span className="font-medium text-teal-300">{formatCurrency(d.y2025Revenue)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">2024 Revenue</span>
                          <span className="font-medium text-violet-300">{formatCurrency(d.y2024Revenue)}</span>
                        </div>
                        {d.changePct !== null && (
                          <div className="flex justify-between gap-6 pt-1 border-t border-slate-800">
                            <span className="text-slate-400">YoY Change</span>
                            <span className={`font-medium ${d.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {d.changePct >= 0 ? '+' : ''}
                              {d.changePct.toFixed(1)}%
                            </span>
                          </div>
                        )}
                      </ChartTooltipShell>
                    );
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="y2024Revenue"
                  stroke="#a78bfa"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 2.5, fill: '#a78bfa', strokeWidth: 0 }}
                  name="2024"
                />
                <Line
                  type="monotone"
                  dataKey="y2025Revenue"
                  stroke="#2dd4bf"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#2dd4bf', stroke: '#0f1623', strokeWidth: 1.5 }}
                  activeDot={{ r: 5 }}
                  name="2025"
                />
              </LineChart>
            ) : (
              <AreaChart data={monthlySeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="trendRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2dd4bf" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#2dd4bf" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={{ stroke: '#1e293b' }} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(Number(v), true)}
                  width={64}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <ChartTooltipShell active={active} label={String(label)}>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Revenue</span>
                          <span className="font-medium text-teal-300">{formatCurrency(d.revenue)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Orders</span>
                          <span className="font-medium text-sky-300">{formatNumber(d.orders)}</span>
                        </div>
                      </ChartTooltipShell>
                    );
                  }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#2dd4bf" fill="url(#trendRevGrad)" strokeWidth={2.5} />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>

        {hasBothYears && (
          <div className="flex items-center gap-5 mt-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-teal-400 inline-block" aria-hidden="true" />
              2025 Net Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-violet-400 inline-block" aria-hidden="true" />
              2024 Net Revenue
            </span>
          </div>
        )}
      </section>

      {/* Average Order Value & Gross Margin Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-800 bg-[#0f1623] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-50">Average Order Value Trend</h2>
            <p className="text-xs text-slate-400 mt-0.5">Net revenue per non-returned order by month</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="aovGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#fbbf24" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={{ stroke: '#1e293b' }} tickLine={false} interval="preserveStartEnd" />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(Number(v), true)}
                  width={64}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <ChartTooltipShell active={active} label={String(label)}>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Avg. Order Value</span>
                          <span className="font-medium text-amber-300">{formatCurrency(d.aov)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Total Orders</span>
                          <span className="font-medium text-sky-300">{formatNumber(d.orders)}</span>
                        </div>
                      </ChartTooltipShell>
                    );
                  }}
                />
                <Area type="monotone" dataKey="aov" stroke="#fbbf24" fill="url(#aovGrad)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0f1623] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-50">Gross Margin % Over Time</h2>
            <p className="text-xs text-slate-400 mt-0.5">Seasonal promo windows typically compress monthly margin</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={{ stroke: '#1e293b' }} tickLine={false} interval="preserveStartEnd" />
                <YAxis
                  domain={['dataMin - 4', 'dataMax + 4']}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(Number(v))}%`}
                  width={44}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <ChartTooltipShell active={active} label={String(label)}>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Gross Margin</span>
                          <span className="font-medium text-sky-300">{formatPercent(d.marginPct)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Gross Profit</span>
                          <span className="font-medium text-indigo-300">{formatCurrency(d.profit)}</span>
                        </div>
                      </ChartTooltipShell>
                    );
                  }}
                />
                <Line type="monotone" dataKey="marginPct" stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 3, fill: '#38bdf8', stroke: '#0f1623', strokeWidth: 1.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Seasonality Heatmap Table */}
      <section className="rounded-xl border border-slate-800 bg-[#0f1623] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-50">Seasonality Matrix (Category × Month)</h2>
            <p className="text-xs text-slate-400 mt-0.5">Net revenue aggregated by calendar month to expose peak demand windows</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Low</span>
            <div className="flex items-center gap-0.5" aria-hidden="true">
              <span className="h-3 w-4 rounded-xs bg-[#17253a] border border-slate-700" />
              <span className="h-3 w-4 rounded-xs bg-[#164e63]" />
              <span className="h-3 w-4 rounded-xs bg-[#115e59]" />
              <span className="h-3 w-4 rounded-xs bg-[#0d9488]" />
              <span className="h-3 w-4 rounded-xs bg-[#2dd4bf]" />
            </div>
            <span>Peak</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse tabular-nums">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400">
                <th className="py-2.5 pl-5 pr-3 text-left font-medium sticky left-0 bg-[#0d1421] min-w-[140px]">Category</th>
                {MONTH_NAMES.map((m) => (
                  <th key={m} className="py-2.5 px-2 text-center font-medium min-w-[70px]">
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {seasonality.categories.map((cat) => (
                <tr key={cat}>
                  <td className="py-2.5 pl-5 pr-3 font-medium text-slate-100 sticky left-0 bg-[#0f1623] border-r border-slate-800/80 whitespace-nowrap">
                    {cat}
                  </td>
                  {MONTH_NAMES.map((m, idx) => {
                    const cell = cellLookup.get(`${cat}::${idx}`) ?? { revenue: 0, orders: 0 };
                    const style = getHeatBackground(cell.revenue, seasonality.maxRevenue);
                    return (
                      <td
                        key={`${cat}-${m}`}
                        title={`${cat} · ${m}: ${formatCurrency(cell.revenue)} across ${cell.orders} orders`}
                        className="p-1"
                      >
                        <div
                          style={style}
                          className="rounded-md py-2 px-1 text-center font-medium"
                        >
                          {cell.revenue > 0 ? formatCurrency(cell.revenue, true) : '—'}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
