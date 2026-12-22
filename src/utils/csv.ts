import { CsvColumnMapping, SaleRecord } from '../types/sales';

export function parseCsvText(text: string): { headers: string[]; rows: string[][] } {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const normalized = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }

  if (rows.length === 0) return { headers: [], rows: [] };
  const [headers, ...dataRows] = rows;
  return { headers, rows: dataRows };
}

function findHeader(headers: string[], candidates: string[]): string {
  const lowered = headers.map((h) => ({ raw: h, key: h.toLowerCase().replace(/[^a-z0-9]/g, '') }));
  for (const cand of candidates) {
    const match = lowered.find((h) => h.key === cand);
    if (match) return match.raw;
  }
  for (const cand of candidates) {
    const match = lowered.find((h) => h.key.includes(cand));
    if (match) return match.raw;
  }
  return '';
}

export function detectColumnMapping(headers: string[]): CsvColumnMapping {
  return {
    date: findHeader(headers, ['date', 'orderdate', 'saledate', 'transactiondate', 'createdat']),
    orderId: findHeader(headers, ['orderid', 'id', 'transactionid', 'invoice', 'invoiceno', 'ordernumber']),
    product: findHeader(headers, ['product', 'productname', 'item', 'itemname', 'title', 'description']),
    sku: findHeader(headers, ['sku', 'productcode', 'itemcode', 'code']),
    category: findHeader(headers, ['category', 'productcategory', 'department', 'group', 'type']),
    region: findHeader(headers, ['region', 'area', 'territory', 'state', 'country', 'market']),
    store: findHeader(headers, ['store', 'branch', 'location', 'outlet', 'warehouse']),
    channel: findHeader(headers, ['channel', 'saleschannel', 'source', 'platform']),
    quantity: findHeader(headers, ['quantity', 'qty', 'units', 'count', 'unitssold']),
    unitPrice: findHeader(headers, ['unitprice', 'price', 'rate', 'sellingprice']),
    revenue: findHeader(headers, ['revenue', 'sales', 'netsales', 'total', 'amount', 'totalsales', 'netrevenue']),
    unitCost: findHeader(headers, ['unitcost', 'cost', 'cogs', 'costprice']),
    profit: findHeader(headers, ['profit', 'grossprofit', 'margin', 'netprofit']),
    discountRate: findHeader(headers, ['discountrate', 'discount', 'discountpct']),
    status: findHeader(headers, ['status', 'orderstatus', 'state']),
    customerSegment: findHeader(headers, ['customersegment', 'segment', 'customertype', 'customer']),
    paymentMethod: findHeader(headers, ['paymentmethod', 'payment', 'paymenttype']),
  };
}

function parseNumber(val: string | undefined, fallback = 0): number {
  if (!val) return fallback;
  const cleaned = val
    .trim()
    .replace(/^(rs\.?|inr)\s*/i, '')
    .replace(/[$,€£₹%\s,]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeDate(val: string | undefined): string {
  if (!val) return '';
  const trimmed = val.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return '';
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function mapRowsToSaleRecords(
  headers: string[],
  rows: string[][],
  mapping: CsvColumnMapping
): { records: SaleRecord[]; skippedRows: number } {
  const indexOf = (name: string) => (name ? headers.indexOf(name) : -1);

  const idx = {
    date: indexOf(mapping.date),
    orderId: indexOf(mapping.orderId),
    product: indexOf(mapping.product),
    sku: indexOf(mapping.sku),
    category: indexOf(mapping.category),
    region: indexOf(mapping.region),
    store: indexOf(mapping.store),
    channel: indexOf(mapping.channel),
    quantity: indexOf(mapping.quantity),
    unitPrice: indexOf(mapping.unitPrice),
    revenue: indexOf(mapping.revenue),
    unitCost: indexOf(mapping.unitCost),
    profit: indexOf(mapping.profit),
    discountRate: indexOf(mapping.discountRate),
    status: indexOf(mapping.status),
    customerSegment: indexOf(mapping.customerSegment),
    paymentMethod: indexOf(mapping.paymentMethod),
  };

  const get = (row: string[], colIdx: number) => (colIdx >= 0 ? row[colIdx] ?? '' : '');

  const records: SaleRecord[] = [];
  let skippedRows = 0;

  rows.forEach((row, i) => {
    const rawDate = normalizeDate(get(row, idx.date));
    if (!rawDate) {
      skippedRows++;
      return;
    }

    const quantity = Math.max(1, Math.round(parseNumber(get(row, idx.quantity), 1)));
    const rawRevenue = idx.revenue >= 0 ? parseNumber(get(row, idx.revenue), NaN) : NaN;
    const rawUnitPrice = idx.unitPrice >= 0 ? parseNumber(get(row, idx.unitPrice), NaN) : NaN;

    let discountRate = idx.discountRate >= 0 ? parseNumber(get(row, idx.discountRate), 0) : 0;
    if (discountRate > 1) discountRate = discountRate / 100;
    discountRate = Math.max(0, Math.min(0.95, discountRate));

    let unitPrice = 0;
    let grossSales = 0;
    let revenue = 0;

    if (Number.isFinite(rawUnitPrice) && rawUnitPrice > 0) {
      unitPrice = rawUnitPrice;
      grossSales = round2(unitPrice * quantity);
      revenue = Number.isFinite(rawRevenue) && rawRevenue >= 0 ? round2(rawRevenue) : round2(grossSales * (1 - discountRate));
    } else if (Number.isFinite(rawRevenue) && rawRevenue >= 0) {
      revenue = round2(rawRevenue);
      grossSales = discountRate < 0.99 ? round2(revenue / (1 - discountRate)) : revenue;
      unitPrice = round2(grossSales / quantity);
    } else {
      skippedRows++;
      return;
    }

    const discountAmount = round2(Math.max(0, grossSales - revenue));
    const rawUnitCost = idx.unitCost >= 0 ? parseNumber(get(row, idx.unitCost), NaN) : NaN;
    const rawProfit = idx.profit >= 0 ? parseNumber(get(row, idx.profit), NaN) : NaN;

    let cost = 0;
    let profit = 0;
    let unitCost = 0;

    if (Number.isFinite(rawUnitCost) && rawUnitCost >= 0) {
      unitCost = rawUnitCost;
      cost = round2(unitCost * quantity);
      profit = Number.isFinite(rawProfit) ? round2(rawProfit) : round2(revenue - cost);
    } else if (Number.isFinite(rawProfit)) {
      profit = round2(rawProfit);
      cost = round2(revenue - profit);
      unitCost = round2(cost / quantity);
    } else {
      // Conservative 58% COGS estimate if user CSV omits cost & profit columns
      cost = round2(revenue * 0.58);
      profit = round2(revenue - cost);
      unitCost = round2(cost / quantity);
    }

    const product = get(row, idx.product) || `Product ${i + 1}`;
    const sku = get(row, idx.sku) || product.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || `SKU-${i + 1}`;
    const category = get(row, idx.category) || 'General';
    const region = get(row, idx.region) || 'Unspecified';
    const channel = get(row, idx.channel) || 'In-Store';
    const store = get(row, idx.store) || `${region} ${channel}`;
    const rawStatus = (get(row, idx.status) || 'Completed').toLowerCase();
    const status = rawStatus.includes('return') || rawStatus.includes('refund') || rawStatus.includes('cancel')
      ? 'Returned'
      : rawStatus.includes('pend') || rawStatus.includes('hold')
      ? 'Pending'
      : 'Completed';

    records.push({
      id: get(row, idx.orderId) || `IMP-${10001 + i}`,
      date: rawDate,
      product,
      sku,
      category,
      region,
      store,
      channel,
      customerSegment: get(row, idx.customerSegment) || 'Consumer',
      paymentMethod: get(row, idx.paymentMethod) || 'Credit Card',
      quantity,
      unitPrice,
      unitCost,
      discountRate,
      grossSales,
      discountAmount,
      revenue,
      cost,
      profit,
      status,
    });
  });

  records.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return { records, skippedRows };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadRecordsCsv(filename: string, records: SaleRecord[]): void {
  const headers = [
    'Order ID',
    'Date',
    'SKU',
    'Product',
    'Category',
    'Region',
    'Store',
    'Channel',
    'Customer Segment',
    'Payment Method',
    'Quantity',
    'Unit Price',
    'Unit Cost',
    'Discount Rate',
    'Net Revenue',
    'Gross Profit',
    'Status',
  ];
  const rows = records.map((r) => [
    r.id,
    r.date,
    r.sku,
    r.product,
    r.category,
    r.region,
    r.store,
    r.channel,
    r.customerSegment,
    r.paymentMethod,
    r.quantity,
    r.unitPrice.toFixed(2),
    r.unitCost.toFixed(2),
    `${(r.discountRate * 100).toFixed(0)}%`,
    r.revenue.toFixed(2),
    r.profit.toFixed(2),
    r.status,
  ]);
  downloadCsvFile(filename, headers, rows);
}

export function downloadSampleCsvTemplate(): void {
  const headers = [
    'Order ID',
    'Date',
    'SKU',
    'Product',
    'Category',
    'Region',
    'Store',
    'Channel',
    'Quantity',
    'Unit Price',
    'Unit Cost',
    'Discount Rate',
    'Status',
    'Customer Segment',
    'Payment Method',
  ];
  const rows = [
    ['ORD-9001', '2025-11-12', 'EL-101', 'Noise-Cancelling Headphones', 'Electronics', 'West', 'San Francisco SoMa', 'In-Store', 2, 20999.00, 11592.00, 0.10, 'Completed', 'Consumer', 'Credit Card'],
    ['ORD-9002', '2025-11-14', 'HK-201', 'Stainless Espresso Machine', 'Home & Kitchen', 'Northeast', 'New York Flagship', 'Online', 1, 31836.00, 18060.00, 0.00, 'Completed', 'Corporate', 'Digital Wallet'],
    ['ORD-9003', '2025-11-18', 'AP-302', 'Waterproof Commuter Jacket', 'Apparel', 'Midwest', 'Chicago Loop', 'In-Store', 1, 15540.00, 6552.00, 0.15, 'Returned', 'Consumer', 'Debit Card'],
    ['ORD-9004', '2025-12-02', 'SO-403', 'All-Weather Running Shoes', 'Sports & Outdoors', 'South', 'Austin Congress', 'Wholesale', 8, 12180.00, 5124.00, 0.20, 'Completed', 'Small Business', 'Credit Card'],
    ['ORD-9005', '2025-12-05', 'BC-501', 'Vitamin C Brightening Serum', 'Beauty & Care', 'West', 'Seattle Pike', 'Online', 3, 5376.00, 1554.00, 0.00, 'Completed', 'Consumer', 'Digital Wallet'],
  ];
  downloadCsvFile('retail-sales-template.csv', headers, rows);
}
