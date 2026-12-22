export type OrderStatus = 'Completed' | 'Returned' | 'Pending';
export type SalesChannel = 'In-Store' | 'Online' | 'Wholesale';
export type CustomerSegment = 'Consumer' | 'Corporate' | 'Small Business';
export type PaymentMethod = 'Credit Card' | 'Debit Card' | 'Digital Wallet' | 'Cash';

export interface SaleRecord {
  id: string;
  date: string; // YYYY-MM-DD
  product: string;
  sku: string;
  category: string;
  region: string;
  store: string;
  channel: SalesChannel | string;
  customerSegment: CustomerSegment | string;
  paymentMethod: PaymentMethod | string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  discountRate: number; // 0 to 1
  grossSales: number;
  discountAmount: number;
  revenue: number; // net sales after discount
  cost: number;
  profit: number;
  status: OrderStatus | string;
}

export interface SalesDataset {
  id: string;
  name: string;
  description: string;
  source: 'builtin' | 'csv';
  importedAt: string;
  records: SaleRecord[];
}

export type DatePreset = 'all' | '2025' | '2024' | 'q4_2025' | 'last_90' | 'custom';

export interface SalesFilters {
  datePreset: DatePreset;
  startDate: string;
  endDate: string;
  region: string;
  category: string;
  channel: string;
}

export type ViewId =
  | 'overview'
  | 'trends'
  | 'products'
  | 'regions'
  | 'transactions'
  | 'import';

export interface KpiMetrics {
  netRevenue: number;
  grossProfit: number;
  grossMarginPct: number;
  totalOrders: number;
  completedOrders: number;
  returnedOrders: number;
  pendingOrders: number;
  unitsSold: number;
  avgOrderValue: number;
  returnRatePct: number;
  avgDiscountPct: number;
  priorRevenue: number | null;
  priorProfit: number | null;
  priorOrders: number | null;
  priorReturnRate: number | null;
  revenueDeltaPct: number | null;
  profitDeltaPct: number | null;
  ordersDeltaPct: number | null;
  returnRateDeltaPts: number | null;
  comparisonLabel: string;
}

export interface PeriodPoint {
  period: string;
  label: string;
  revenue: number;
  profit: number;
  cost: number;
  orders: number;
  units: number;
  aov: number;
  marginPct: number;
}

export interface YoyMonthPoint {
  monthIndex: number;
  month: string;
  y2024Revenue: number;
  y2025Revenue: number;
  y2024Orders: number;
  y2025Orders: number;
  changePct: number | null;
}

export interface CategorySummary {
  category: string;
  revenue: number;
  profit: number;
  cost: number;
  units: number;
  orders: number;
  marginPct: number;
  sharePct: number;
  avgDiscountPct: number;
  returnRatePct: number;
}

export interface ChannelSummary {
  channel: string;
  revenue: number;
  profit: number;
  orders: number;
  units: number;
  aov: number;
  marginPct: number;
  sharePct: number;
}

export interface RegionSummary {
  region: string;
  revenue: number;
  profit: number;
  orders: number;
  units: number;
  marginPct: number;
  sharePct: number;
  aov: number;
  channels: Record<string, number>;
}

export interface StoreSummary {
  store: string;
  region: string;
  channel: string;
  revenue: number;
  profit: number;
  orders: number;
  units: number;
  marginPct: number;
  sharePct: number;
  returnRatePct: number;
}

export interface ProductSummary {
  sku: string;
  product: string;
  category: string;
  revenue: number;
  profit: number;
  units: number;
  orders: number;
  avgPrice: number;
  marginPct: number;
  avgDiscountPct: number;
  returnRatePct: number;
  sharePct: number;
}

export interface DiscountTierSummary {
  tier: string;
  orders: number;
  units: number;
  revenue: number;
  profit: number;
  marginPct: number;
  avgOrderValue: number;
}

export interface SeasonalityCell {
  monthIndex: number;
  month: string;
  category: string;
  revenue: number;
  orders: number;
}

export interface StatisticalInsight {
  label: string;
  value: string;
  detail: string;
}

export interface CsvColumnMapping {
  date: string;
  orderId: string;
  product: string;
  sku: string;
  category: string;
  region: string;
  store: string;
  channel: string;
  quantity: string;
  unitPrice: string;
  revenue: string;
  unitCost: string;
  profit: string;
  discountRate: string;
  status: string;
  customerSegment: string;
  paymentMethod: string;
}
