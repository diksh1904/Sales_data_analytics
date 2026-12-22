import {
  CategorySummary,
  ChannelSummary,
  DatePreset,
  DiscountTierSummary,
  KpiMetrics,
  PeriodPoint,
  ProductSummary,
  RegionSummary,
  SaleRecord,
  SalesFilters,
  SeasonalityCell,
  StatisticalInsight,
  StoreSummary,
  YoyMonthPoint,
} from '../types/sales';

export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatCurrency(value: number, compact = false): string {
  if (compact) {
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs >= 10_000_000) return `${sign}₹${(abs / 10_000_000).toFixed(2)}Cr`;
    if (abs >= 100_000) return `${sign}₹${(abs / 100_000).toFixed(1)}L`;
    if (abs >= 1_000) return `${sign}₹${(abs / 1_000).toFixed(1)}k`;
    return `${sign}₹${abs.toFixed(0)}`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Math.abs(value) >= 100 ? 0 : 2,
  }).format(value);
}

export function formatCurrencyExact(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-IN').format(Math.round(value));
}

export function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`;
}

export function getDateBounds(records: SaleRecord[]): { minDate: string; maxDate: string } {
  if (records.length === 0) return { minDate: '', maxDate: '' };
  let minDate = records[0].date;
  let maxDate = records[0].date;
  for (const r of records) {
    if (r.date < minDate) minDate = r.date;
    if (r.date > maxDate) maxDate = r.date;
  }
  return { minDate, maxDate };
}

function resolvePresetRange(preset: DatePreset, records: SaleRecord[], customStart: string, customEnd: string): { start: string; end: string } {
  const { minDate, maxDate } = getDateBounds(records);
  if (preset === '2025') return { start: '2025-01-01', end: '2025-12-31' };
  if (preset === '2024') return { start: '2024-01-01', end: '2024-12-31' };
  if (preset === 'q4_2025') return { start: '2025-10-01', end: '2025-12-31' };
  if (preset === 'last_90' && maxDate) {
    const d = new Date(`${maxDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 89);
    return { start: d.toISOString().slice(0, 10), end: maxDate };
  }
  if (preset === 'custom') return { start: customStart || minDate, end: customEnd || maxDate };
  return { start: minDate, end: maxDate };
}

export function filterRecords(records: SaleRecord[], filters: SalesFilters): SaleRecord[] {
  const { start, end } = resolvePresetRange(filters.datePreset, records, filters.startDate, filters.endDate);
  return records.filter((r) => {
    if (start && r.date < start) return false;
    if (end && r.date > end) return false;
    if (filters.region !== 'All' && r.region !== filters.region) return false;
    if (filters.category !== 'All' && r.category !== filters.category) return false;
    if (filters.channel !== 'All' && r.channel !== filters.channel) return false;
    return true;
  });
}

function sumFinancials(records: SaleRecord[]) {
  let netRevenue = 0;
  let grossProfit = 0;
  let unitsSold = 0;
  let discountSum = 0;
  let completedOrders = 0;
  let returnedOrders = 0;
  let pendingOrders = 0;

  for (const r of records) {
    const isReturned = r.status === 'Returned';
    if (!isReturned) {
      netRevenue += r.revenue;
      grossProfit += r.profit;
      unitsSold += r.quantity;
    }
    discountSum += r.discountRate;
    if (r.status === 'Completed') completedOrders++;
    else if (r.status === 'Returned') returnedOrders++;
    else pendingOrders++;
  }

  const totalOrders = records.length;
  const activeOrders = totalOrders - returnedOrders;
  const avgOrderValue = activeOrders > 0 ? netRevenue / activeOrders : 0;
  const grossMarginPct = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;
  const returnRatePct = totalOrders > 0 ? (returnedOrders / totalOrders) * 100 : 0;
  const avgDiscountPct = totalOrders > 0 ? (discountSum / totalOrders) * 100 : 0;

  return {
    netRevenue,
    grossProfit,
    grossMarginPct,
    totalOrders,
    completedOrders,
    returnedOrders,
    pendingOrders,
    unitsSold,
    avgOrderValue,
    returnRatePct,
    avgDiscountPct,
  };
}

function getPriorPeriodRecords(allRecords: SaleRecord[], filters: SalesFilters): { records: SaleRecord[]; label: string } {
  // Apply non-date filters first
  const scoped = allRecords.filter((r) => {
    if (filters.region !== 'All' && r.region !== filters.region) return false;
    if (filters.category !== 'All' && r.category !== filters.category) return false;
    if (filters.channel !== 'All' && r.channel !== filters.channel) return false;
    return true;
  });

  if (filters.datePreset === '2025') {
    return {
      records: scoped.filter((r) => r.date >= '2024-01-01' && r.date <= '2024-12-31'),
      label: 'vs. 2024',
    };
  }
  if (filters.datePreset === 'q4_2025') {
    return {
      records: scoped.filter((r) => r.date >= '2024-10-01' && r.date <= '2024-12-31'),
      label: 'vs. Q4 2024',
    };
  }
  if (filters.datePreset === 'last_90' || filters.datePreset === 'custom') {
    const { start, end } = resolvePresetRange(filters.datePreset, allRecords, filters.startDate, filters.endDate);
    if (!start || !end) return { records: [], label: '' };
    const startDt = new Date(`${start}T00:00:00Z`);
    const endDt = new Date(`${end}T00:00:00Z`);
    const spanDays = Math.max(1, Math.round((endDt.getTime() - startDt.getTime()) / 86400000) + 1);
    const prevEnd = new Date(startDt);
    prevEnd.setUTCDate(prevEnd.getUTCDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setUTCDate(prevStart.getUTCDate() - spanDays + 1);
    const pStart = prevStart.toISOString().slice(0, 10);
    const pEnd = prevEnd.toISOString().slice(0, 10);
    return {
      records: scoped.filter((r) => r.date >= pStart && r.date <= pEnd),
      label: `vs. prior ${spanDays}d`,
    };
  }
  if (filters.datePreset === 'all') {
    const years = Array.from(new Set(scoped.map((r) => r.date.slice(0, 4)))).sort();
    if (years.includes('2024') && years.includes('2025')) {
      return {
        records: scoped.filter((r) => r.date.startsWith('2024')),
        label: '2025 vs. 2024',
      };
    }
  }
  return { records: [], label: '' };
}

export function computeKpis(allRecords: SaleRecord[], filteredRecords: SaleRecord[], filters: SalesFilters): KpiMetrics {
  const current = sumFinancials(filteredRecords);
  const priorMeta = getPriorPeriodRecords(allRecords, filters);

  let compareCurrent = current;
  if (filters.datePreset === 'all' && priorMeta.label === '2025 vs. 2024') {
    const y2025 = filteredRecords.filter((r) => r.date.startsWith('2025'));
    compareCurrent = sumFinancials(y2025);
  }

  const hasPrior = priorMeta.records.length > 0;
  const prior = hasPrior ? sumFinancials(priorMeta.records) : null;

  const pctDelta = (curr: number, prev: number) => (prev > 0 ? ((curr - prev) / prev) * 100 : null);

  return {
    ...current,
    priorRevenue: prior ? prior.netRevenue : null,
    priorProfit: prior ? prior.grossProfit : null,
    priorOrders: prior ? prior.totalOrders : null,
    priorReturnRate: prior ? prior.returnRatePct : null,
    revenueDeltaPct: prior ? pctDelta(compareCurrent.netRevenue, prior.netRevenue) : null,
    profitDeltaPct: prior ? pctDelta(compareCurrent.grossProfit, prior.grossProfit) : null,
    ordersDeltaPct: prior ? pctDelta(compareCurrent.totalOrders, prior.totalOrders) : null,
    returnRateDeltaPts: prior ? compareCurrent.returnRatePct - prior.returnRatePct : null,
    comparisonLabel: hasPrior ? priorMeta.label : 'No prior period',
  };
}

export function computeTimeSeries(records: SaleRecord[], granularity: 'monthly' | 'quarterly'): PeriodPoint[] {
  const map = new Map<string, { revenue: number; profit: number; cost: number; orders: number; activeOrders: number; units: number }>();

  for (const r of records) {
    const year = r.date.slice(0, 4);
    const monthNum = parseInt(r.date.slice(5, 7), 10);
    if (!Number.isFinite(monthNum)) continue;
    const key = granularity === 'monthly' ? r.date.slice(0, 7) : `${year}-Q${Math.ceil(monthNum / 3)}`;

    const entry = map.get(key) ?? { revenue: 0, profit: 0, cost: 0, orders: 0, activeOrders: 0, units: 0 };
    entry.orders += 1;
    if (r.status !== 'Returned') {
      entry.revenue += r.revenue;
      entry.profit += r.profit;
      entry.cost += r.cost;
      entry.units += r.quantity;
      entry.activeOrders += 1;
    }
    map.set(key, entry);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, v]) => {
      let label = period;
      if (granularity === 'monthly') {
        const y = period.slice(2, 4);
        const mIdx = parseInt(period.slice(5, 7), 10) - 1;
        label = `${MONTH_NAMES[mIdx]} '${y}`;
      } else {
        const [y, q] = period.split('-');
        label = `${q} '${y.slice(2)}`;
      }
      return {
        period,
        label,
        revenue: Math.round(v.revenue * 100) / 100,
        profit: Math.round(v.profit * 100) / 100,
        cost: Math.round(v.cost * 100) / 100,
        orders: v.orders,
        units: v.units,
        aov: v.activeOrders > 0 ? v.revenue / v.activeOrders : 0,
        marginPct: v.revenue > 0 ? (v.profit / v.revenue) * 100 : 0,
      };
    });
}

export function computeYoyComparison(records: SaleRecord[]): YoyMonthPoint[] {
  const buckets = MONTH_NAMES.map((month, monthIndex) => ({
    monthIndex,
    month,
    y2024Revenue: 0,
    y2025Revenue: 0,
    y2024Orders: 0,
    y2025Orders: 0,
    changePct: null as number | null,
  }));

  for (const r of records) {
    const year = r.date.slice(0, 4);
    const mIdx = parseInt(r.date.slice(5, 7), 10) - 1;
    if (mIdx < 0 || mIdx > 11) continue;
    if (year === '2024') {
      buckets[mIdx].y2024Orders += 1;
      if (r.status !== 'Returned') buckets[mIdx].y2024Revenue += r.revenue;
    } else if (year === '2025') {
      buckets[mIdx].y2025Orders += 1;
      if (r.status !== 'Returned') buckets[mIdx].y2025Revenue += r.revenue;
    }
  }

  for (const b of buckets) {
    b.y2024Revenue = Math.round(b.y2024Revenue);
    b.y2025Revenue = Math.round(b.y2025Revenue);
    b.changePct = b.y2024Revenue > 0 ? ((b.y2025Revenue - b.y2024Revenue) / b.y2024Revenue) * 100 : null;
  }

  return buckets;
}

export function computeCategoryBreakdown(records: SaleRecord[]): CategorySummary[] {
  const map = new Map<string, { revenue: number; profit: number; cost: number; units: number; orders: number; returned: number; discountSum: number }>();
  let totalRev = 0;

  for (const r of records) {
    const e = map.get(r.category) ?? { revenue: 0, profit: 0, cost: 0, units: 0, orders: 0, returned: 0, discountSum: 0 };
    e.orders += 1;
    e.discountSum += r.discountRate;
    if (r.status === 'Returned') {
      e.returned += 1;
    } else {
      e.revenue += r.revenue;
      e.profit += r.profit;
      e.cost += r.cost;
      e.units += r.quantity;
      totalRev += r.revenue;
    }
    map.set(r.category, e);
  }

  return Array.from(map.entries())
    .map(([category, v]) => ({
      category,
      revenue: v.revenue,
      profit: v.profit,
      cost: v.cost,
      units: v.units,
      orders: v.orders,
      marginPct: v.revenue > 0 ? (v.profit / v.revenue) * 100 : 0,
      sharePct: totalRev > 0 ? (v.revenue / totalRev) * 100 : 0,
      avgDiscountPct: v.orders > 0 ? (v.discountSum / v.orders) * 100 : 0,
      returnRatePct: v.orders > 0 ? (v.returned / v.orders) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function computeChannelBreakdown(records: SaleRecord[]): ChannelSummary[] {
  const map = new Map<string, { revenue: number; profit: number; orders: number; activeOrders: number; units: number }>();
  let totalRev = 0;

  for (const r of records) {
    const e = map.get(r.channel) ?? { revenue: 0, profit: 0, orders: 0, activeOrders: 0, units: 0 };
    e.orders += 1;
    if (r.status !== 'Returned') {
      e.revenue += r.revenue;
      e.profit += r.profit;
      e.units += r.quantity;
      e.activeOrders += 1;
      totalRev += r.revenue;
    }
    map.set(r.channel, e);
  }

  return Array.from(map.entries())
    .map(([channel, v]) => ({
      channel,
      revenue: v.revenue,
      profit: v.profit,
      orders: v.orders,
      units: v.units,
      aov: v.activeOrders > 0 ? v.revenue / v.activeOrders : 0,
      marginPct: v.revenue > 0 ? (v.profit / v.revenue) * 100 : 0,
      sharePct: totalRev > 0 ? (v.revenue / totalRev) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function computeRegionBreakdown(records: SaleRecord[]): RegionSummary[] {
  const map = new Map<string, { revenue: number; profit: number; orders: number; activeOrders: number; units: number; channels: Record<string, number> }>();
  let totalRev = 0;

  for (const r of records) {
    const e = map.get(r.region) ?? { revenue: 0, profit: 0, orders: 0, activeOrders: 0, units: 0, channels: {} };
    e.orders += 1;
    if (r.status !== 'Returned') {
      e.revenue += r.revenue;
      e.profit += r.profit;
      e.units += r.quantity;
      e.activeOrders += 1;
      e.channels[r.channel] = (e.channels[r.channel] ?? 0) + r.revenue;
      totalRev += r.revenue;
    }
    map.set(r.region, e);
  }

  return Array.from(map.entries())
    .map(([region, v]) => ({
      region,
      revenue: v.revenue,
      profit: v.profit,
      orders: v.orders,
      units: v.units,
      marginPct: v.revenue > 0 ? (v.profit / v.revenue) * 100 : 0,
      sharePct: totalRev > 0 ? (v.revenue / totalRev) * 100 : 0,
      aov: v.activeOrders > 0 ? v.revenue / v.activeOrders : 0,
      channels: v.channels,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function computeStoreLeaderboard(records: SaleRecord[]): StoreSummary[] {
  const map = new Map<string, { region: string; channel: string; revenue: number; profit: number; orders: number; returned: number; units: number }>();
  let totalRev = 0;

  for (const r of records) {
    const e = map.get(r.store) ?? { region: r.region, channel: r.channel, revenue: 0, profit: 0, orders: 0, returned: 0, units: 0 };
    e.orders += 1;
    if (r.status === 'Returned') {
      e.returned += 1;
    } else {
      e.revenue += r.revenue;
      e.profit += r.profit;
      e.units += r.quantity;
      totalRev += r.revenue;
    }
    map.set(r.store, e);
  }

  return Array.from(map.entries())
    .map(([store, v]) => ({
      store,
      region: v.region,
      channel: v.channel,
      revenue: v.revenue,
      profit: v.profit,
      orders: v.orders,
      units: v.units,
      marginPct: v.revenue > 0 ? (v.profit / v.revenue) * 100 : 0,
      sharePct: totalRev > 0 ? (v.revenue / totalRev) * 100 : 0,
      returnRatePct: v.orders > 0 ? (v.returned / v.orders) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function computeProductBreakdown(records: SaleRecord[]): ProductSummary[] {
  const map = new Map<
    string,
    { product: string; category: string; revenue: number; profit: number; units: number; orders: number; returned: number; discountSum: number; priceSum: number }
  >();
  let totalRev = 0;

  for (const r of records) {
    const key = r.sku;
    const e = map.get(key) ?? {
      product: r.product,
      category: r.category,
      revenue: 0,
      profit: 0,
      units: 0,
      orders: 0,
      returned: 0,
      discountSum: 0,
      priceSum: 0,
    };
    e.orders += 1;
    e.discountSum += r.discountRate;
    e.priceSum += r.unitPrice;
    if (r.status === 'Returned') {
      e.returned += 1;
    } else {
      e.revenue += r.revenue;
      e.profit += r.profit;
      e.units += r.quantity;
      totalRev += r.revenue;
    }
    map.set(key, e);
  }

  return Array.from(map.entries())
    .map(([sku, v]) => ({
      sku,
      product: v.product,
      category: v.category,
      revenue: v.revenue,
      profit: v.profit,
      units: v.units,
      orders: v.orders,
      avgPrice: v.orders > 0 ? v.priceSum / v.orders : 0,
      marginPct: v.revenue > 0 ? (v.profit / v.revenue) * 100 : 0,
      avgDiscountPct: v.orders > 0 ? (v.discountSum / v.orders) * 100 : 0,
      returnRatePct: v.orders > 0 ? (v.returned / v.orders) * 100 : 0,
      sharePct: totalRev > 0 ? (v.revenue / totalRev) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function computeDiscountTiers(records: SaleRecord[]): DiscountTierSummary[] {
  const tiers = [
    { tier: 'Full Price (0%)', min: 0, max: 0.0001 },
    { tier: 'Light (1–10%)', min: 0.0001, max: 0.1001 },
    { tier: 'Moderate (11–20%)', min: 0.1001, max: 0.2001 },
    { tier: 'Deep (21%+)', min: 0.2001, max: 1.01 },
  ];

  return tiers.map((t) => {
    let orders = 0;
    let activeOrders = 0;
    let units = 0;
    let revenue = 0;
    let profit = 0;

    for (const r of records) {
      if (r.discountRate >= t.min && r.discountRate < t.max) {
        orders += 1;
        if (r.status !== 'Returned') {
          activeOrders += 1;
          units += r.quantity;
          revenue += r.revenue;
          profit += r.profit;
        }
      }
    }

    return {
      tier: t.tier,
      orders,
      units,
      revenue,
      profit,
      marginPct: revenue > 0 ? (profit / revenue) * 100 : 0,
      avgOrderValue: activeOrders > 0 ? revenue / activeOrders : 0,
    };
  });
}

export function computeSeasonalityMatrix(records: SaleRecord[]): { categories: string[]; cells: SeasonalityCell[]; maxRevenue: number } {
  const catSet = new Set<string>();
  const map = new Map<string, { revenue: number; orders: number }>();

  for (const r of records) {
    const mIdx = parseInt(r.date.slice(5, 7), 10) - 1;
    if (mIdx < 0 || mIdx > 11) continue;
    catSet.add(r.category);
    const key = `${r.category}::${mIdx}`;
    const e = map.get(key) ?? { revenue: 0, orders: 0 };
    e.orders += 1;
    if (r.status !== 'Returned') e.revenue += r.revenue;
    map.set(key, e);
  }

  const categories = Array.from(catSet).sort();
  const cells: SeasonalityCell[] = [];
  let maxRevenue = 0;

  for (const category of categories) {
    for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
      const e = map.get(`${category}::${monthIndex}`) ?? { revenue: 0, orders: 0 };
      if (e.revenue > maxRevenue) maxRevenue = e.revenue;
      cells.push({
        monthIndex,
        month: MONTH_NAMES[monthIndex],
        category,
        revenue: e.revenue,
        orders: e.orders,
      });
    }
  }

  return { categories, cells, maxRevenue };
}

export function computeStatisticalInsights(records: SaleRecord[]): StatisticalInsight[] {
  if (records.length === 0) return [];

  const monthly = computeTimeSeries(records, 'monthly');
  const peakMonth = monthly.reduce((best, cur) => (cur.revenue > best.revenue ? cur : best), monthly[0]);
  const lowMonth = monthly.reduce((best, cur) => (cur.revenue < best.revenue ? cur : best), monthly[0]);

  const categories = computeCategoryBreakdown(records);
  const topCat = categories[0];
  const highestMarginCat = [...categories].sort((a, b) => b.marginPct - a.marginPct)[0];

  const discounts = computeDiscountTiers(records);
  const fullPrice = discounts[0];
  const deepDiscount = discounts[3];

  const insights: StatisticalInsight[] = [];

  if (peakMonth) {
    insights.push({
      label: 'Peak revenue month',
      value: peakMonth.label,
      detail: `${formatCurrency(peakMonth.revenue, true)} net revenue across ${formatNumber(peakMonth.orders)} orders (${formatPercent(peakMonth.marginPct)} margin).`,
    });
  }

  if (lowMonth && peakMonth && lowMonth.period !== peakMonth.period && lowMonth.revenue > 0) {
    const ratio = peakMonth.revenue / lowMonth.revenue;
    insights.push({
      label: 'Seasonal spread',
      value: `${ratio.toFixed(1)}×`,
      detail: `Peak month (${peakMonth.label}) outperformed lowest month (${lowMonth.label}, ${formatCurrency(lowMonth.revenue, true)}).`,
    });
  }

  if (topCat && highestMarginCat) {
    insights.push({
      label: 'Highest margin category',
      value: highestMarginCat.category,
      detail: `${formatPercent(highestMarginCat.marginPct)} gross margin, compared with ${topCat.category} at ${formatPercent(topCat.marginPct)} (${formatPercent(topCat.sharePct)} of revenue).`,
    });
  }

  if (fullPrice && deepDiscount && fullPrice.orders > 0 && deepDiscount.orders > 0) {
    const erosion = fullPrice.marginPct - deepDiscount.marginPct;
    insights.push({
      label: 'Discount margin impact',
      value: `${erosion >= 0 ? '-' : '+'}${Math.abs(erosion).toFixed(1)} pts`,
      detail: `Deep discounts (21%+) averaged ${formatPercent(deepDiscount.marginPct)} margin vs. ${formatPercent(fullPrice.marginPct)} at full price.`,
    });
  }

  return insights;
}
