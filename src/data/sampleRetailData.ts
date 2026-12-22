import {
  CustomerSegment,
  OrderStatus,
  PaymentMethod,
  SaleRecord,
  SalesChannel,
  SalesDataset,
} from '../types/sales';

// Deterministic Mulberry32 PRNG for reproducible analytics across reloads
function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CatalogItem {
  sku: string;
  product: string;
  category: string;
  unitPrice: number;
  unitCost: number;
  weight: number;
}

const CATALOG: CatalogItem[] = [
  // Electronics
  { sku: 'EL-101', product: 'Noise-Cancelling Headphones', category: 'Electronics', unitPrice: 249.99, unitCost: 138.0, weight: 1.4 },
  { sku: 'EL-102', product: '4K Smart Monitor 27"', category: 'Electronics', unitPrice: 419.0, unitCost: 268.0, weight: 0.9 },
  { sku: 'EL-103', product: 'Portable Bluetooth Speaker', category: 'Electronics', unitPrice: 89.99, unitCost: 44.5, weight: 1.7 },
  { sku: 'EL-104', product: 'Mechanical Wireless Keyboard', category: 'Electronics', unitPrice: 129.0, unitCost: 62.0, weight: 1.3 },
  // Home & Kitchen
  { sku: 'HK-201', product: 'Stainless Espresso Machine', category: 'Home & Kitchen', unitPrice: 379.0, unitCost: 215.0, weight: 0.85 },
  { sku: 'HK-202', product: 'Cast Iron Dutch Oven 6qt', category: 'Home & Kitchen', unitPrice: 149.5, unitCost: 72.0, weight: 1.2 },
  { sku: 'HK-203', product: 'Air Purifier HEPA Pro', category: 'Home & Kitchen', unitPrice: 219.0, unitCost: 118.0, weight: 1.0 },
  { sku: 'HK-204', product: 'Ceramic Knife Set (5-Piece)', category: 'Home & Kitchen', unitPrice: 94.0, unitCost: 39.0, weight: 1.35 },
  // Apparel
  { sku: 'AP-301', product: 'Merino Wool Crewneck', category: 'Apparel', unitPrice: 118.0, unitCost: 46.0, weight: 1.6 },
  { sku: 'AP-302', product: 'Waterproof Commuter Jacket', category: 'Apparel', unitPrice: 185.0, unitCost: 78.0, weight: 1.15 },
  { sku: 'AP-303', product: 'Tailored Stretch Chinos', category: 'Apparel', unitPrice: 84.0, unitCost: 31.0, weight: 1.8 },
  { sku: 'AP-304', product: 'Leather Everyday Tote', category: 'Apparel', unitPrice: 164.0, unitCost: 68.0, weight: 0.95 },
  // Sports & Outdoors
  { sku: 'SO-401', product: 'Insulated Trail Bottle 32oz', category: 'Sports & Outdoors', unitPrice: 42.0, unitCost: 14.5, weight: 2.0 },
  { sku: 'SO-402', product: 'Carbon Trekking Poles', category: 'Sports & Outdoors', unitPrice: 112.0, unitCost: 52.0, weight: 0.9 },
  { sku: 'SO-403', product: 'All-Weather Running Shoes', category: 'Sports & Outdoors', unitPrice: 145.0, unitCost: 61.0, weight: 1.45 },
  { sku: 'SO-404', product: 'Ultralight Daypack 24L', category: 'Sports & Outdoors', unitPrice: 98.0, unitCost: 41.0, weight: 1.25 },
  // Beauty & Care
  { sku: 'BC-501', product: 'Vitamin C Brightening Serum', category: 'Beauty & Care', unitPrice: 64.0, unitCost: 18.5, weight: 1.8 },
  { sku: 'BC-502', product: 'Mineral Daily SPF 50', category: 'Beauty & Care', unitPrice: 38.0, unitCost: 11.0, weight: 2.1 },
  { sku: 'BC-503', product: 'Botanical Hair Repair Oil', category: 'Beauty & Care', unitPrice: 52.0, unitCost: 15.2, weight: 1.4 },
  { sku: 'BC-504', product: 'Sonic Facial Cleansing Brush', category: 'Beauty & Care', unitPrice: 119.0, unitCost: 49.0, weight: 0.9 },
];

const REGIONS_WITH_STORES: Array<{
  region: string;
  weight: number;
  stores: string[];
}> = [
  {
    region: 'Northeast',
    weight: 0.28,
    stores: ['New York Flagship', 'Boston Newbury', 'Philadelphia Market'],
  },
  {
    region: 'West',
    weight: 0.30,
    stores: ['San Francisco SoMa', 'Seattle Pike', 'Denver Cherry Creek'],
  },
  {
    region: 'Midwest',
    weight: 0.20,
    stores: ['Chicago Loop', 'Minneapolis North', 'Columbus Short North'],
  },
  {
    region: 'South',
    weight: 0.22,
    stores: ['Austin Congress', 'Atlanta Midtown', 'Miami Wynwood'],
  },
];

// Monthly seasonality multipliers (Jan -> Dec)
const MONTH_SEASONALITY = [
  0.76, 0.72, 0.88, 0.92, 0.98, 1.04, 0.96, 1.12, 0.99, 1.05, 1.32, 1.56,
];

function pickWeighted<T>(rng: () => number, items: T[], getWeight: (item: T) => number): T {
  const total = items.reduce((sum, item) => sum + getWeight(item), 0);
  let r = rng() * total;
  for (const item of items) {
    r -= getWeight(item);
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function generateSampleRecords(): SaleRecord[] {
  const rng = createRng(20250419);
  const records: SaleRecord[] = [];
  let seq = 10001;

  for (const year of [2024, 2025]) {
    // Realistic YoY growth ~14% in 2025
    const yearFactor = year === 2025 ? 1.14 : 1.0;

    for (let month = 0; month < 12; month++) {
      const season = MONTH_SEASONALITY[month];
      const baseOrders = Math.round(58 * season * yearFactor + (rng() - 0.5) * 10);
      const maxDay = daysInMonth(year, month);

      for (let i = 0; i < baseOrders; i++) {
        const day = 1 + Math.floor(rng() * maxDay);
        const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

        // Slight seasonal tilt in category weights
        const item = pickWeighted(rng, CATALOG, (c) => {
          let w = c.weight;
          if ((month === 10 || month === 11) && (c.category === 'Electronics' || c.category === 'Home & Kitchen')) {
            w *= 1.45;
          }
          if ((month === 4 || month === 5 || month === 6) && c.category === 'Sports & Outdoors') {
            w *= 1.4;
          }
          if ((month === 7 || month === 8) && c.category === 'Apparel') {
            w *= 1.35;
          }
          return w;
        });

        const regionObj = pickWeighted(rng, REGIONS_WITH_STORES, (r) => r.weight);

        // Channel distribution shifts subtly toward Online in 2025
        const chRoll = rng();
        const onlineThreshold = year === 2025 ? 0.85 : 0.81;
        const channel: SalesChannel =
          chRoll < 0.44 ? 'In-Store' : chRoll < onlineThreshold ? 'Online' : 'Wholesale';

        const store =
          channel === 'Online'
            ? `${regionObj.region} Online Hub`
            : channel === 'Wholesale'
            ? `${regionObj.region} B2B Desk`
            : regionObj.stores[Math.floor(rng() * regionObj.stores.length)];

        const segment: CustomerSegment =
          channel === 'Wholesale'
            ? rng() < 0.65
              ? 'Corporate'
              : 'Small Business'
            : rng() < 0.84
            ? 'Consumer'
            : rng() < 0.6
            ? 'Small Business'
            : 'Corporate';

        const paymentRoll = rng();
        const paymentMethod: PaymentMethod =
          channel === 'Online'
            ? paymentRoll < 0.58
              ? 'Credit Card'
              : paymentRoll < 0.88
              ? 'Digital Wallet'
              : 'Debit Card'
            : paymentRoll < 0.46
            ? 'Credit Card'
            : paymentRoll < 0.72
            ? 'Debit Card'
            : paymentRoll < 0.90
            ? 'Digital Wallet'
            : 'Cash';

        const quantity =
          channel === 'Wholesale'
            ? 4 + Math.floor(rng() * 14)
            : segment === 'Corporate'
            ? 2 + Math.floor(rng() * 5)
            : rng() < 0.68
            ? 1
            : rng() < 0.88
            ? 2
            : 3;

        // Discount rates peak in Nov/Dec promo window and Wholesale orders
        let discountRate = 0;
        const dRoll = rng();
        if (channel === 'Wholesale') {
          discountRate = dRoll < 0.25 ? 0.1 : dRoll < 0.7 ? 0.15 : 0.2;
        } else if (month === 10 || month === 11) {
          discountRate = dRoll < 0.22 ? 0 : dRoll < 0.45 ? 0.1 : dRoll < 0.78 ? 0.15 : 0.25;
        } else {
          discountRate = dRoll < 0.58 ? 0 : dRoll < 0.76 ? 0.05 : dRoll < 0.91 ? 0.1 : dRoll < 0.98 ? 0.15 : 0.2;
        }

        // Minor unit price variation over time (+2% inflation drift in 2025 on select SKUs)
        const INR_RATE = 84;
        const priceFactor = year === 2025 ? 1.02 : 1.0;
        const unitPrice = Math.round(item.unitPrice * INR_RATE * priceFactor);
        const unitCost = Math.round(item.unitCost * INR_RATE * (year === 2025 ? 1.01 : 1.0));

        const grossSales = round2(unitPrice * quantity);
        const discountAmount = round2(grossSales * discountRate);
        const revenue = round2(grossSales - discountAmount);
        const cost = round2(unitCost * quantity);
        const profit = round2(revenue - cost);

        // Order status — slightly higher return rate on Apparel & Online
        let returnProb = 0.042;
        if (item.category === 'Apparel') returnProb += 0.032;
        if (channel === 'Online') returnProb += 0.022;
        if (discountRate >= 0.2) returnProb += 0.015;

        const statusRoll = rng();
        let status: OrderStatus = 'Completed';
        if (statusRoll < returnProb) {
          status = 'Returned';
        } else if (year === 2025 && month === 11 && day > 24 && rng() < 0.16) {
          status = 'Pending';
        }

        records.push({
          id: `ORD-${seq++}`,
          date,
          product: item.product,
          sku: item.sku,
          category: item.category,
          region: regionObj.region,
          store,
          channel,
          customerSegment: segment,
          paymentMethod,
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
      }
    }
  }

  return records.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
}

export const BUILTIN_DATASET: SalesDataset = {
  id: 'builtin-retail-2024-2025',
  name: 'North American Retail (2024–2025)',
  description: 'Sample multi-channel retail dataset covering 20 SKUs across 12 store branches, Online, and Wholesale.',
  source: 'builtin',
  importedAt: '2025-12-31',
  records: generateSampleRecords(),
};
