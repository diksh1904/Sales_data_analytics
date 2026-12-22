import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpDown } from 'lucide-react';
import { SaleRecord } from '../../types/sales';
import {
  computeRegionBreakdown,
  computeStoreLeaderboard,
  formatCurrency,
  formatNumber,
  formatPercent,
} from '../../utils/analytics';
import { ChartTooltipShell } from '../ChartTooltip';

interface RegionsViewProps {
  records: SaleRecord[];
}

type StoreSort = 'revenue' | 'profit' | 'marginPct' | 'orders' | 'sharePct' | 'returnRatePct';

const CHANNEL_COLORS = ['#2dd4bf', '#38bdf8', '#a78bfa', '#fbbf24', '#fb7185'];

export function RegionsView({ records }: RegionsViewProps) {
  const [storeSort, setStoreSort] = useState<StoreSort>('revenue');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [channelFilter, setChannelFilter] = useState<string>('All');

  const regions = useMemo(() => computeRegionBreakdown(records), [records]);
  const allStores = useMemo(() => computeStoreLeaderboard(records), [records]);

  const channels = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) set.add(r.channel);
    return Array.from(set).sort();
  }, [records]);

  const stackedData = useMemo(() => {
    return regions.map((reg) => {
      const total = reg.revenue || 1;
      const entry: Record<string, string | number> = { region: reg.region, _total: reg.revenue };
      for (const ch of channels) {
        entry[ch] = Number((((reg.channels[ch] ?? 0) / total) * 100).toFixed(1));
      }
      return entry;
    });
  }, [regions, channels]);

  const sortedStores = useMemo(() => {
    const scoped =
      channelFilter === 'All' ? allStores : allStores.filter((s) => s.channel === channelFilter);
    return [...scoped].sort((a, b) => {
      const diff = a[storeSort] - b[storeSort];
      return sortDir === 'desc' ? -diff : diff;
    });
  }, [allStores, channelFilter, storeSort, sortDir]);

  const handleSort = (key: StoreSort) => {
    if (storeSort === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setStoreSort(key);
      setSortDir('desc');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="rounded-xl border border-slate-800 bg-[#0f1623] p-5 sm:p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-50">Regional Revenue &amp; Profit</h2>
            <p className="text-xs text-slate-400 mt-0.5">Net revenue compared directly against gross profit per territory</p>
          </div>
          <div className="h-64 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regions} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="regBarRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2dd4bf" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#0d9488" stopOpacity={0.65} />
                  </linearGradient>
                  <linearGradient id="regBarProf" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0.6} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                <XAxis dataKey="region" tick={{ fontSize: 12, fill: '#e2e8f0' }} axisLine={{ stroke: '#1e293b' }} tickLine={false} />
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
                    const row = payload[0].payload;
                    return (
                      <ChartTooltipShell active={active} label={String(label)}>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Revenue</span>
                          <span className="font-medium text-teal-300">{formatCurrency(row.revenue)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Profit</span>
                          <span className="font-medium text-violet-300">{formatCurrency(row.profit)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Avg. Order Value</span>
                          <span className="font-medium text-amber-300">{formatCurrency(row.aov)}</span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-400">Margin</span>
                          <span className="font-medium text-slate-200">{formatPercent(row.marginPct)}</span>
                        </div>
                      </ChartTooltipShell>
                    );
                  }}
                />
                <Bar dataKey="revenue" fill="url(#regBarRev)" radius={[4, 4, 0, 0]} maxBarSize={36} name="Net Revenue" />
                <Bar dataKey="profit" fill="url(#regBarProf)" radius={[4, 4, 0, 0]} maxBarSize={36} name="Gross Profit" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-5 mt-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-teal-400 inline-block" aria-hidden="true" />
              Net Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-violet-400 inline-block" aria-hidden="true" />
              Gross Profit
            </span>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0f1623] p-5 sm:p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-50">Channel Mix by Region</h2>
            <p className="text-xs text-slate-400 mt-0.5">Percentage share of regional revenue originating from each channel</p>
          </div>
          <div className="h-64 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stackedData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                <XAxis dataKey="region" tick={{ fontSize: 12, fill: '#e2e8f0' }} axisLine={{ stroke: '#1e293b' }} tickLine={false} />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                  width={42}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <ChartTooltipShell active={active} label={String(label)}>
                        {payload.map((entry) => (
                          <div key={String(entry.dataKey)} className="flex justify-between gap-6">
                            <span className="text-slate-400">{entry.name}</span>
                            <span className="font-medium text-slate-100">{Number(entry.value).toFixed(1)}%</span>
                          </div>
                        ))}
                      </ChartTooltipShell>
                    );
                  }}
                />
                {channels.map((ch, idx) => (
                  <Bar
                    key={ch}
                    dataKey={ch}
                    stackId="mix"
                    fill={CHANNEL_COLORS[idx % CHANNEL_COLORS.length]}
                    fillOpacity={0.88}
                    maxBarSize={48}
                    name={ch}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-3 text-xs text-slate-300">
            {channels.map((ch, idx) => (
              <span key={ch} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="h-2.5 w-2.5 rounded-xs inline-block"
                  style={{ backgroundColor: CHANNEL_COLORS[idx % CHANNEL_COLORS.length] }}
                  aria-hidden="true"
                />
                {ch}
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Store & Channel Branch Leaderboard */}
      <section className="rounded-xl border border-slate-800 bg-[#0f1623] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-50">Branch &amp; Desk Leaderboard</h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {sortedStores.length} locations ranked by sales performance
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg" role="group" aria-label="Filter stores by channel">
            {['All', ...channels].map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannelFilter(ch)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  channelFilter === ch
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/60 text-xs font-medium text-slate-400">
                <th className="py-2.5 pl-5 pr-3 text-left font-medium">Location</th>
                <th className="py-2.5 px-3 text-left font-medium">Region</th>
                <th className="py-2.5 px-3 text-left font-medium">Channel</th>
                {(['orders', 'revenue', 'sharePct', 'profit', 'marginPct', 'returnRatePct'] as StoreSort[]).map((key) => {
                  const labels: Record<StoreSort, string> = {
                    orders: 'Orders',
                    revenue: 'Net Revenue',
                    sharePct: 'Share',
                    profit: 'Gross Profit',
                    marginPct: 'Margin',
                    returnRatePct: 'Returns',
                  };
                  return (
                    <th
                      key={key}
                      className={`py-2.5 font-medium text-right ${key === 'returnRatePct' ? 'pl-3 pr-5' : 'px-3'}`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSort(key)}
                        className={`inline-flex items-center gap-1 hover:text-slate-100 whitespace-nowrap ${
                          storeSort === key ? 'text-teal-300' : 'text-slate-400'
                        }`}
                      >
                        <span>{labels[key]}</span>
                        <ArrowUpDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {sortedStores.map((s) => (
                <tr key={`${s.store}-${s.channel}`} className="hover:bg-slate-800/45 transition-colors">
                  <td className="py-2.5 pl-5 pr-3 font-medium text-slate-100 whitespace-nowrap">{s.store}</td>
                  <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">{s.region}</td>
                  <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">{s.channel}</td>
                  <td className="py-2.5 px-3 text-right text-slate-300">{formatNumber(s.orders)}</td>
                  <td className="py-2.5 px-3 text-right font-medium text-teal-300">{formatCurrency(s.revenue)}</td>
                  <td className="py-2.5 px-3 text-right text-slate-400">{formatPercent(s.sharePct)}</td>
                  <td className="py-2.5 px-3 text-right text-violet-300">{formatCurrency(s.profit)}</td>
                  <td className="py-2.5 px-3 text-right font-medium text-emerald-300">{formatPercent(s.marginPct)}</td>
                  <td className={`py-2.5 pl-3 pr-5 text-right ${s.returnRatePct >= 9 ? 'text-rose-400 font-medium' : 'text-slate-400'}`}>
                    {formatPercent(s.returnRatePct)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
