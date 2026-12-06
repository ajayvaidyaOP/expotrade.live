/**
 * Demo mode — lets anyone explore the full app UI with clearly-labelled
 * sample data, without a running backend (e.g. for client previews).
 *
 * Activated only from the "Explore live demo" buttons; a persistent banner
 * inside the app shows that sample data is in use. Real accounts and the
 * production API are completely unaffected.
 */
import { FALLBACK_PLANS } from './sample-data';

const DEMO_FLAG = 'freshmcalc_demo';
const DEMO_CALCS_KEY = 'freshmcalc_demo_calcs';

export function isDemoMode(): boolean {
  try {
    return localStorage.getItem(DEMO_FLAG) === '1';
  } catch {
    return false;
  }
}

export function demoUser(role: 'CUSTOMER' | 'ADMIN' = 'CUSTOMER') {
  const in60Days = new Date(Date.now() + 60 * 86_400_000).toISOString();
  const in30DaysAgo = new Date(Date.now() - 30 * 86_400_000).toISOString();
  return {
    email: 'demo@freshmcalc.com',
    role,
    status: 'ACTIVE',
    firstName: 'Demo',
    lastName: 'Trader',
    phone: '+91 98220 00000',
    company: 'GreenValley Exports',
    country: 'India',
    city: 'Nashik',
    planEntitlements: {
      dubaiRatesAccess: true,
      calculatorAccess: true,
      pdfExportAccess: true,
      savedCalculationsAccess: true,
    },
    activeSubscription: {
      planName: 'Quarterly',
      active: true,
      status: 'ACTIVE',
      currentPeriodStart: in30DaysAgo,
      currentPeriodEnd: in60Days,
      amountPaid: 129900,
    },
  };
}

export function enableDemo(role: 'CUSTOMER' | 'ADMIN' = 'CUSTOMER') {
  localStorage.setItem(DEMO_FLAG, '1');
  localStorage.setItem('freshmcalc_token', 'demo-token');
  localStorage.setItem('freshmcalc_user', JSON.stringify(demoUser(role)));
}

export function setDemoRole(role: 'CUSTOMER' | 'ADMIN') {
  localStorage.setItem('freshmcalc_user', JSON.stringify(demoUser(role)));
}

/**
 * Turn demo mode fully off. Must be called before any real sign-in attempt
 * (and on every sign-out): while the flag is set, the API layer answers
 * login requests locally with a fake CUSTOMER session and the real backend
 * is never contacted, so a real ADMIN could never reach the admin area.
 */
export function disableDemo() {
  try {
    localStorage.removeItem(DEMO_FLAG);
  } catch {
    /* storage unavailable — nothing to clear */
  }
}

/* ------------------------------------------------------------------ data */

const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

const DEMO_RATES = [
  { productName: 'Pomegranate', variety: 'Wonderful', grade: 'Grade A', priceAmount: 42.5, pricingUnit: 'per box', packagingDetails: '5 kg export carton', updated: 18 },
  { productName: 'Pomegranate', variety: 'Bhagwa', grade: 'Grade A', priceAmount: 39.75, pricingUnit: 'per box', packagingDetails: '5 kg export carton', updated: 65 },
  { productName: 'Green Chilli', variety: 'G4', grade: 'Export grade', priceAmount: 18.75, pricingUnit: 'per box', packagingDetails: '4 kg carton', updated: 24 },
  { productName: 'Banana', variety: 'Robusta', grade: 'Premium', priceAmount: 31, pricingUnit: 'per carton', packagingDetails: '13 kg carton', updated: 31 },
  { productName: 'Mango', variety: 'Alphonso', grade: 'Premium', priceAmount: 96, pricingUnit: 'per box', packagingDetails: '3.5 kg gift box', updated: 42 },
  { productName: 'Mango', variety: 'Kesar', grade: 'Grade A', priceAmount: 54, pricingUnit: 'per box', packagingDetails: '4 kg carton', updated: 130 },
  { productName: 'Onion', variety: 'Red', grade: '55mm+', priceAmount: 2.4, pricingUnit: 'per kg', packagingDetails: '25 kg mesh bag', updated: 55 },
  { productName: 'Grapes', variety: 'Thompson Seedless', grade: 'Export grade', priceAmount: 38.25, pricingUnit: 'per box', packagingDetails: '4.5 kg punnet box', updated: 63 },
  { productName: 'Okra', variety: 'Tender', grade: 'Export pack', priceAmount: 16.5, pricingUnit: 'per box', packagingDetails: '4 kg carton', updated: 78 },
  { productName: 'Drumstick', variety: 'PKM-1', grade: 'Long', priceAmount: 22, pricingUnit: 'per box', packagingDetails: '5 kg carton', updated: 96 },
  { productName: 'Curry Leaves', variety: 'Fresh bunch', grade: 'Export grade', priceAmount: 14, pricingUnit: 'per box', packagingDetails: '2 kg ventilated box', updated: 150 },
  { productName: 'Bitter Gourd', variety: 'Palee', grade: 'Grade A', priceAmount: 15.25, pricingUnit: 'per box', packagingDetails: '4 kg carton', updated: 320 },
].map((r, i) => ({
  id: i + 1,
  productName: r.productName,
  variety: r.variety,
  grade: r.grade,
  marketName: 'Al Aweer Wholesale Market',
  country: 'UAE',
  city: 'Dubai',
  priceAmount: r.priceAmount,
  currency: 'AED',
  pricingUnit: r.pricingUnit,
  packagingDetails: r.packagingDetails,
  originCountry: 'India',
  effectiveDateTime: minsAgo(r.updated),
  lastUpdated: minsAgo(r.updated),
  dataSource: 'ADMIN',
  sourceReference: 'demo-sample',
  automaticallyFetched: false,
  status: 'PUBLISHED',
}));

// Extra destination markets so the multi-country flow can be explored in demo mode.
const EXTRA_MARKET_RATES = [
  { productName: 'Pomegranate', variety: 'Wonderful', grade: 'Grade A', priceAmount: 44, pricingUnit: 'per box', packagingDetails: '5 kg export carton', updated: 40, marketName: 'Jeddah Central Fruit Market', country: 'Saudi Arabia', city: 'Jeddah', currency: 'SAR' },
  { productName: 'Onion', variety: 'Red', grade: '55mm+', priceAmount: 2.9, pricingUnit: 'per kg', packagingDetails: '25 kg mesh bag', updated: 70, marketName: 'Jeddah Central Fruit Market', country: 'Saudi Arabia', city: 'Jeddah', currency: 'SAR' },
  { productName: 'Pomegranate', variety: 'Bhagwa', grade: 'Grade A', priceAmount: 12.5, pricingUnit: 'per box', packagingDetails: '4 kg export carton', updated: 90, marketName: 'Rotterdam Wholesale Market', country: 'Netherlands', city: 'Rotterdam', currency: 'EUR' },
].map((r, i) => ({
  id: 100 + i,
  productName: r.productName,
  variety: r.variety,
  grade: r.grade,
  marketName: r.marketName,
  country: r.country,
  city: r.city,
  priceAmount: r.priceAmount,
  currency: r.currency,
  pricingUnit: r.pricingUnit,
  packagingDetails: r.packagingDetails,
  originCountry: 'India',
  effectiveDateTime: minsAgo(r.updated),
  lastUpdated: minsAgo(r.updated),
  dataSource: 'ADMIN',
  sourceReference: 'demo-sample',
  automaticallyFetched: false,
  status: 'PUBLISHED',
}));
DEMO_RATES.push(...EXTRA_MARKET_RATES);

const DEMO_MARKETS: any[] = [
  { countryId: 1, name: 'United Arab Emirates', code: 'ARE', currencyCode: 'AED', vatRatePercent: 5, defaultCommissionPercent: 5, destinationEnabled: true },
  { countryId: 2, name: 'Saudi Arabia', code: 'SAU', currencyCode: 'SAR', vatRatePercent: 15, defaultCommissionPercent: 4, destinationEnabled: true },
  { countryId: 3, name: 'Netherlands', code: 'NLD', currencyCode: 'EUR', vatRatePercent: 9, defaultCommissionPercent: 3, destinationEnabled: true },
  { countryId: 4, name: 'Oman', code: 'OMN', currencyCode: 'OMR', vatRatePercent: 5, defaultCommissionPercent: 4, destinationEnabled: false },
];

// "1 unit = N INR". OMR is intentionally missing so the "no rate yet" warning can be seen.
const DEMO_FX: any[] = [
  { id: 1, currency: 'AED', inrPerUnit: 23.98, effectiveDate: minsAgo(120), source: 'Demo bank rate', updatedBy: 'admin@freshmcalc.com' },
  { id: 2, currency: 'SAR', inrPerUnit: 24.3, effectiveDate: minsAgo(120), source: 'Demo bank rate', updatedBy: 'admin@freshmcalc.com' },
  { id: 3, currency: 'EUR', inrPerUnit: 96.5, effectiveDate: minsAgo(120), source: 'Demo bank rate', updatedBy: 'admin@freshmcalc.com' },
  { id: 4, currency: 'USD', inrPerUnit: 91.2, effectiveDate: minsAgo(120), source: 'Demo bank rate', updatedBy: 'admin@freshmcalc.com' },
];

const inDays = (d: number, hour = 8) => {
  const t = new Date(Date.now() + d * 86_400_000);
  t.setHours(hour, 0, 0, 0);
  return t.toISOString();
};

const DEMO_DOC_SERVICES: any[] = [
  { id: 1, code: 'IEC_NEW', name: 'IEC New', description: 'Importer-Exporter Code from DGFT.', category: 'Registration', iconKey: 'badge', turnaroundDays: 4, active: true, sortOrder: 10, startingPrice: 1499, planCount: 1 },
  { id: 2, code: 'DSC_CLASS3', name: 'DSC Class-3 (2 Years)', description: 'Digital Signature Certificate.', category: 'Digital Signature', iconKey: 'key', turnaroundDays: 3, active: true, sortOrder: 20, startingPrice: 1299, planCount: 1 },
  { id: 3, code: 'APEDA_NEW', name: 'APEDA / RCMC New (F&V)', description: 'APEDA registration for fruit and vegetable exporters.', category: 'APEDA', iconKey: 'leaf', turnaroundDays: 5, active: true, sortOrder: 30, startingPrice: 2999, planCount: 1 },
];

const DEMO_COUNTRY_PRODUCTS: Record<number, Set<number>> = {};

const DEMO_VESSELS: any[] = [
  { id: 1, vesselName: 'MSC Aurora', voyageNumber: 'FA441W', shippingLine: 'MSC', originPortId: 1, originPortName: 'JNPA / Nhava Sheva', originCountry: 'India', destinationPortId: 4, destinationPortName: 'Jebel Ali Port, Dubai', destinationCountry: 'United Arab Emirates', containerType: 'REEFER', cutoffAt: inDays(3, 18), etd: inDays(5), eta: inDays(10), transitDays: 5, freightAmount: 1450, freightCurrency: 'USD', notes: 'Direct service', active: true, scheduleStatus: 'UPCOMING' },
  { id: 2, vesselName: 'Maersk Salalah', voyageNumber: '612E', shippingLine: 'Maersk', originPortId: 2, originPortName: 'Mundra Port', originCountry: 'India', destinationPortId: 4, destinationPortName: 'Jebel Ali Port, Dubai', destinationCountry: 'United Arab Emirates', containerType: 'REEFER', cutoffAt: inDays(6, 18), etd: inDays(8), eta: inDays(12), transitDays: 4, freightAmount: 118000, freightCurrency: 'INR', notes: null, active: true, scheduleStatus: 'UPCOMING' },
  { id: 3, vesselName: 'CMA CGM Jeddah Express', voyageNumber: 'JX207', shippingLine: 'CMA CGM', originPortId: 1, originPortName: 'JNPA / Nhava Sheva', originCountry: 'India', destinationPortId: 5, destinationPortName: 'Jeddah Islamic Port', destinationCountry: 'Saudi Arabia', containerType: 'REEFER', cutoffAt: inDays(4, 18), etd: inDays(6), eta: inDays(16), transitDays: 10, freightAmount: 1750, freightCurrency: 'USD', notes: null, active: true, scheduleStatus: 'UPCOMING' },
  { id: 4, vesselName: 'Hapag Rotterdam Bridge', voyageNumber: 'RB093', shippingLine: 'Hapag-Lloyd', originPortId: 1, originPortName: 'JNPA / Nhava Sheva', originCountry: 'India', destinationPortId: 6, destinationPortName: 'Port of Rotterdam', destinationCountry: 'Netherlands', containerType: 'REEFER', cutoffAt: inDays(9, 18), etd: inDays(11), eta: inDays(33), transitDays: 22, freightAmount: 3100, freightCurrency: 'USD', notes: 'Via Suez', active: true, scheduleStatus: 'UPCOMING' },
];

const DEMO_PRODUCTS = [
  { id: 1, name: 'Pomegranate', category: 'FRUIT', status: 'ACTIVE' },
  { id: 2, name: 'Green Chilli', category: 'VEGETABLE', status: 'ACTIVE' },
  { id: 3, name: 'Banana', category: 'FRUIT', status: 'ACTIVE' },
  { id: 4, name: 'Mango', category: 'FRUIT', status: 'ACTIVE' },
  { id: 5, name: 'Onion', category: 'VEGETABLE', status: 'ACTIVE' },
  { id: 6, name: 'Grapes', category: 'FRUIT', status: 'ACTIVE' },
  { id: 7, name: 'Okra', category: 'VEGETABLE', status: 'ACTIVE' },
  { id: 8, name: 'Drumstick', category: 'VEGETABLE', status: 'ACTIVE' },
];

const DEMO_VARIETIES = [
  { id: 1, productId: 1, productName: 'Pomegranate', variety: 'Wonderful', grade: 'Grade A', defaultPackagingUnit: 'per box', status: 'ACTIVE' },
  { id: 2, productId: 1, productName: 'Pomegranate', variety: 'Bhagwa', grade: 'Grade A', defaultPackagingUnit: 'per box', status: 'ACTIVE' },
  { id: 3, productId: 2, productName: 'Green Chilli', variety: 'G4', grade: 'Export grade', defaultPackagingUnit: 'per box', status: 'ACTIVE' },
  { id: 4, productId: 3, productName: 'Banana', variety: 'Robusta', grade: 'Premium', defaultPackagingUnit: 'per carton', status: 'ACTIVE' },
  { id: 5, productId: 4, productName: 'Mango', variety: 'Alphonso', grade: 'Premium', defaultPackagingUnit: 'per box', status: 'ACTIVE' },
  { id: 6, productId: 5, productName: 'Onion', variety: 'Red', grade: '55mm+', defaultPackagingUnit: 'per kg', status: 'ACTIVE' },
  { id: 7, productId: 6, productName: 'Grapes', variety: 'Thompson Seedless', grade: 'Export grade', defaultPackagingUnit: 'per box', status: 'ACTIVE' },
];

const DEMO_PORTS = [
  { id: 1, name: 'JNPA / Nhava Sheva', unlocode: 'INNSA', portType: 'SEA', countryName: 'India', cityName: 'Mumbai', supportsContainer: true, supportsReefer: true, active: true },
  { id: 2, name: 'Mundra Port', unlocode: 'INMUN', portType: 'SEA', countryName: 'India', cityName: 'Mundra', supportsContainer: true, supportsReefer: true, active: true },
  { id: 3, name: 'Chennai Port', unlocode: 'INMAA', portType: 'SEA', countryName: 'India', cityName: 'Chennai', supportsContainer: true, supportsReefer: true, active: true },
  { id: 4, name: 'Jebel Ali Port, Dubai', unlocode: 'AEJEA', portType: 'SEA', countryName: 'United Arab Emirates', cityName: 'Dubai', supportsContainer: true, supportsReefer: true, active: true },
  { id: 5, name: 'Jeddah Islamic Port', unlocode: 'SAJED', portType: 'SEA', countryName: 'Saudi Arabia', cityName: 'Jeddah', supportsContainer: true, supportsReefer: true, active: true },
  { id: 6, name: 'Port of Rotterdam', unlocode: 'NLRTM', portType: 'SEA', countryName: 'Netherlands', cityName: 'Rotterdam', supportsContainer: true, supportsReefer: true, active: true },
];

const DEMO_ROUTES = [
  { id: 1, originPortId: 1, originPortName: 'JNPA / Nhava Sheva', destinationPortId: 4, destinationPortName: 'Jebel Ali Port, Dubai', transitTimeDays: 5, operational: true, transshipmentRequired: false },
  { id: 2, originPortId: 2, originPortName: 'Mundra Port', destinationPortId: 4, destinationPortName: 'Jebel Ali Port, Dubai', transitTimeDays: 4, operational: true, transshipmentRequired: false },
  { id: 3, originPortId: 3, originPortName: 'Chennai Port', destinationPortId: 4, destinationPortName: 'Jebel Ali Port, Dubai', transitTimeDays: 8, operational: true, transshipmentRequired: true },
];

const DEMO_QUOTES = [
  { id: 1, routeId: 1, containerType: 'REEFER', amount: 1850, currency: 'USD', source: 'Demo sample quote' },
  { id: 2, routeId: 2, containerType: 'REEFER', amount: 1720, currency: 'USD', source: 'Demo sample quote' },
  { id: 3, routeId: 1, containerType: '40HC', amount: 1350, currency: 'USD', source: 'Demo sample quote' },
];

// Port-charge demo records are intentionally empty; no rates are fabricated.
const DEMO_PORT_CHARGES: any[] = [];

function seedCalculations(): any[] {
  return [
    {
      id: 101, referenceNumber: 'FMC-2026-0101', product: 'Pomegranate', variety: 'Wonderful', grade: 'Grade A',
      originPort: 'JNPA / Nhava Sheva', destinationPort: 'Jebel Ali Port, Dubai', containerType: 'REEFER',
      numberOfBoxes: 1000, netWeightKg: 5000, conversionRateInrToAed: 0.044,
      totalLandedCostAed: 24390.4, grossProfitAed: 18109.6, profitMarginPercent: 42.6, expectedRevenueAed: 42500,
      costPerBoxAed: 24.39, costPerKgAed: 4.88, createdAt: minsAgo(60 * 26), status: 'SAVED',
    },
    {
      id: 102, referenceNumber: 'FMC-2026-0098', product: 'Green Chilli', variety: 'G4', grade: 'Export grade',
      originPort: 'Mundra Port', destinationPort: 'Jebel Ali Port, Dubai', containerType: 'REEFER',
      numberOfBoxes: 1400, netWeightKg: 5600, conversionRateInrToAed: 0.044,
      totalLandedCostAed: 13552, grossProfitAed: 12698, profitMarginPercent: 48.4, expectedRevenueAed: 26250,
      costPerBoxAed: 9.68, costPerKgAed: 2.42, createdAt: minsAgo(60 * 72), status: 'SAVED',
    },
    {
      id: 103, referenceNumber: 'FMC-2026-0091', product: 'Banana', variety: 'Robusta', grade: 'Premium',
      originPort: 'JNPA / Nhava Sheva', destinationPort: 'Jebel Ali Port, Dubai', containerType: '40HC',
      numberOfBoxes: 1080, netWeightKg: 14040, conversionRateInrToAed: 0.0438,
      totalLandedCostAed: 24710, grossProfitAed: 8770, profitMarginPercent: 26.2, expectedRevenueAed: 33480,
      costPerBoxAed: 22.88, costPerKgAed: 1.76, createdAt: minsAgo(60 * 140), status: 'SAVED',
    },
  ];
}

function loadCalculations(): any[] {
  try {
    const raw = localStorage.getItem(DEMO_CALCS_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  const seed = seedCalculations();
  try { localStorage.setItem(DEMO_CALCS_KEY, JSON.stringify(seed)); } catch { /* ignore */ }
  return seed;
}

function computeDemoCalculation(body: any) {
  const boxes = Number(body.numberOfBoxes) || 0;
  const netKg = Number(body.netWeightKg) || 0;
  const fx = Number(body.conversionRateInrToAed) || 0.044;
  const items: any[] = Array.isArray(body.items) ? body.items : [];

  const purchaseInr = items.length
    ? items.filter((i) => i.costGroup === 'PURCHASE').reduce((s, i) => s + Number(i.amount || 0), 0)
    : body.productCostUnit === 'per kg'
      ? Number(body.productCostPerUnit) * netKg
      : Number(body.productCostPerUnit) * boxes;

  const groupTotal = (group: string) =>
    items.filter((i) => i.costGroup === group).reduce((s, i) => s + Number(i.amount || 0), 0);

  const totalOriginInr = groupTotal('ORIGIN');
  const totalFreightInr = groupTotal('FREIGHT');
  const totalDestinationInr = groupTotal('DESTINATION');
  const totalCommissionTaxInr = groupTotal('COMMISSION_TAX');

  const totalShipmentInr =
    purchaseInr + totalOriginInr + totalFreightInr + totalDestinationInr + totalCommissionTaxInr;
  const landedAed = totalShipmentInr * fx;
  const revenueAed =
    body.expectedDubaiSellingPriceUnit === 'per kg'
      ? Number(body.expectedDubaiSellingPricePerUnit) * netKg
      : Number(body.expectedDubaiSellingPricePerUnit) * boxes;
  const profit = revenueAed - landedAed;

  return {
    ...body,
    id: Date.now(),
    referenceNumber: `FMC-DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
    totalPurchaseInr: Number(purchaseInr.toFixed(2)),
    totalOriginInr: Number(totalOriginInr.toFixed(2)),
    totalFreightInr: Number(totalFreightInr.toFixed(2)),
    totalDestinationInr: Number(totalDestinationInr.toFixed(2)),
    totalCommissionTaxInr: Number(totalCommissionTaxInr.toFixed(2)),
    totalShipmentCostInr: Number(totalShipmentInr.toFixed(2)),
    totalLandedCostAed: Number(landedAed.toFixed(2)),
    costPerBoxAed: boxes > 0 ? Number((landedAed / boxes).toFixed(2)) : 0,
    costPerKgAed: netKg > 0 ? Number((landedAed / netKg).toFixed(2)) : 0,
    costPerTonneAed: netKg > 0 ? Number(((landedAed / netKg) * 1000).toFixed(2)) : 0,
    expectedRevenueAed: Number(revenueAed.toFixed(2)),
    grossProfitAed: Number(profit.toFixed(2)),
    profitPerBoxAed: boxes > 0 ? Number((profit / boxes).toFixed(2)) : 0,
    profitMarginPercent: revenueAed > 0 ? Number(((profit / revenueAed) * 100).toFixed(2)) : 0,
    items,
    createdAt: new Date().toISOString(),
    status: 'DRAFT',
  };
}

/* ---------------------------------------------------------------- adapter */

function ok(config: any, data: any, status = 200) {
  return Promise.resolve({ data, status, statusText: 'OK (demo)', headers: {}, config });
}

/** Axios adapter that answers every API route with demo sample data. */
export function demoAdapter(config: any) {
  const url: string = config.url || '';
  const method: string = (config.method || 'get').toLowerCase();
  const body = config.data ? JSON.parse(config.data) : {};

  if (url.includes('/auth/')) {
    return ok(config, { token: 'demo-token', email: body.email || 'demo@freshmcalc.com', role: 'CUSTOMER', status: 'ACTIVE' });
  }
  if (url.endsWith('/admin/users') && method === 'get') {
    return ok(config, [
      {
        id: 1, email: 'demo@freshmcalc.com', firstName: 'Demo', lastName: 'Trader', company: 'Fresh Produce Exports',
        role: 'CUSTOMER', status: 'ACTIVE', createdAt: minsAgo(60 * 24 * 45), activePlanName: 'Quarterly',
        currentPeriodEnd: new Date(Date.now() + 45 * 86_400_000).toISOString(),
      },
      {
        id: 2, email: 'admin@freshmcalc.com', firstName: 'Admin', lastName: '', company: 'Expotrade Live',
        role: 'ADMIN', status: 'ACTIVE', createdAt: minsAgo(60 * 24 * 90), activePlanName: null, currentPeriodEnd: null,
      },
    ]);
  }
  if (/\/markets\/destinations\/\d+\/products/.test(url)) {
    const id = Number(url.match(/destinations\/(\d+)\/products/)?.[1]);
    if (method === 'put') DEMO_COUNTRY_PRODUCTS[id] = new Set<number>((body.productIds || []).map(Number));
    // Until the demo admin chooses, every country trades every demo product.
    const chosen = DEMO_COUNTRY_PRODUCTS[id];
    return ok(config, DEMO_PRODUCTS.map((p: any) => ({
      productId: p.id, name: p.name, category: p.category || null, status: p.status || 'ACTIVE',
      enabled: chosen ? chosen.has(p.id) : true,
    })));
  }
  if (url.includes('/markets/destinations')) {
    if (method === 'put') {
      const id = Number(url.match(/destinations\/(\d+)/)?.[1]);
      const market = DEMO_MARKETS.find((m) => m.countryId === id);
      if (market) Object.assign(market, body);
      return ok(config, market);
    }
    const adminView = url.endsWith('/admin');
    return ok(config, adminView ? DEMO_MARKETS : DEMO_MARKETS.filter((m) => m.destinationEnabled));
  }
  if (url.includes('/markets/exchange-rates')) {
    if (method === 'post') {
      const row = { id: Date.now(), currency: body.currency, inrPerUnit: body.inrPerUnit, effectiveDate: new Date().toISOString(), source: body.source || 'Demo entry', updatedBy: 'admin@freshmcalc.com' };
      const at = DEMO_FX.findIndex((r) => r.currency === row.currency);
      if (at >= 0) DEMO_FX[at] = row;
      else DEMO_FX.push(row);
      return ok(config, row, 201);
    }
    return ok(config, DEMO_FX);
  }
  if (url.includes('/doc-services') || url.includes('/doc-orders') || url.includes('/doc-plans') || url.includes('/doc-fields')) {
    if (method !== 'get') {
      return Promise.reject({ isAxiosError: true, config, response: { status: 400, data: { message: 'Document orders and edits are not available in the demo.' } } });
    }
    const one = url.match(/doc-services\/(\d+)/);
    if (one) {
      const svc = DEMO_DOC_SERVICES.find((d) => d.id === Number(one[1])) || DEMO_DOC_SERVICES[0];
      return ok(config, {
        ...svc,
        instructions: 'Keep your PAN, Aadhaar and bank details ready.',
        plans: [{ id: svc.id * 10, name: 'Standard', description: 'Filing and certificate by email', price: svc.startingPrice, validityLabel: null, turnaroundDays: null, active: true, sortOrder: 1 }],
        fields: [
          { id: svc.id * 100 + 1, fieldKey: 'applicant_name', label: 'Applicant / firm name', fieldType: 'TEXT', required: true, placeholder: 'As per PAN', helpText: null, options: [], sortOrder: 10, active: true },
          { id: svc.id * 100 + 2, fieldKey: 'pan_number', label: 'PAN number', fieldType: 'TEXT', required: true, placeholder: 'ABCDE1234F', helpText: null, options: [], sortOrder: 20, active: true },
        ],
      });
    }
    if (url.includes('/doc-services')) return ok(config, DEMO_DOC_SERVICES);
    return ok(config, []);
  }
  if (url.includes('/vessels')) {
    if (method === 'post') {
      const row = { id: Date.now(), active: true, scheduleStatus: 'UPCOMING', ...body };
      DEMO_VESSELS.push(row);
      return ok(config, row, 201);
    }
    if (method === 'put') {
      const id = Number(url.match(/vessels\/(\d+)/)?.[1]);
      const row = DEMO_VESSELS.find((v) => v.id === id);
      if (row) Object.assign(row, body);
      return ok(config, row);
    }
    return ok(config, url.endsWith('/admin') ? DEMO_VESSELS : DEMO_VESSELS.filter((v) => v.active));
  }
  if (url.endsWith('/rates/history') && method === 'get') {
    return ok(config, DEMO_RATES.filter((rate) => rate.status === 'PUBLISHED'));
  }
  if (url.endsWith('/rates/admin') && method === 'get') return ok(config, DEMO_RATES);
  if (url.endsWith('/rates') && method === 'get') {
    return ok(config, DEMO_RATES.filter((rate) => rate.status === 'PUBLISHED'));
  }
  if (url.includes('/rates') && method === 'post' && url.includes('/stale')) {
    const id = Number(url.match(/\/rates\/(\d+)\/stale/)?.[1]);
    const rate = DEMO_RATES.find((item) => item.id === id);
    if (rate) rate.status = 'STALE';
    return ok(config, { ok: true });
  }
  if (url.includes('/rates') && method === 'post' && url.includes('/publish')) {
    const id = Number(url.match(/\/rates\/(\d+)\/publish/)?.[1]);
    const rate = DEMO_RATES.find((item) => item.id === id);
    if (rate) {
      rate.status = 'PUBLISHED';
      rate.lastUpdated = new Date().toISOString();
    }
    return ok(config, rate || null);
  }
  if (url.endsWith('/rates') && method === 'post') {
    const variety = DEMO_VARIETIES.find((v) => v.id === Number(body.productVarietyId));
    DEMO_RATES.unshift({
      id: Date.now(),
      productName: variety?.productName || 'Product',
      variety: variety?.variety || '',
      grade: variety?.grade || '',
      marketName: body.marketName || 'Al Aweer Wholesale Market',
      country: body.country || 'UAE', city: body.city || 'Dubai',
      priceAmount: Number(body.priceAmount) || 0, currency: body.currency || 'AED',
      pricingUnit: body.pricingUnit || 'per box', packagingDetails: body.packagingDetails || '',
      originCountry: body.originCountry || 'India',
      effectiveDateTime: new Date().toISOString(), lastUpdated: new Date().toISOString(),
      dataSource: 'ADMIN', sourceReference: body.sourceReference || 'demo',
      automaticallyFetched: false, status: 'DRAFT',
    });
    return ok(config, DEMO_RATES[0], 201);
  }
  if (url.includes('/products/varieties') && method === 'get') return ok(config, DEMO_VARIETIES);
  if (url.includes('/products/varieties') && method === 'post') {
    const product = DEMO_PRODUCTS.find((p) => p.id === Number(body.productId));
    const v = { id: Date.now(), productName: product?.name || '', status: 'ACTIVE', ...body };
    DEMO_VARIETIES.push(v);
    return ok(config, v, 201);
  }
  if (url.includes('/products') && method === 'get') return ok(config, DEMO_PRODUCTS);
  if (url.includes('/products') && method === 'post') {
    const p = { id: Date.now(), status: 'ACTIVE', ...body };
    DEMO_PRODUCTS.push(p);
    return ok(config, p, 201);
  }
  if (url.endsWith('/ports/charges/admin') && method === 'get') return ok(config, DEMO_PORT_CHARGES);
  if (url.endsWith('/ports/charges') && method === 'get') {
    const params = config.params || {};
    const originPortId = Number(params.originPortId);
    const destinationPortId = Number(params.destinationPortId);
    const now = Date.now();
    const applicable = DEMO_PORT_CHARGES.filter((charge) => {
      const portMatches = (charge.portId === originPortId && charge.direction === 'ORIGIN')
        || (charge.portId === destinationPortId && charge.direction === 'DESTINATION');
      const containerMatches = !charge.containerType || charge.containerType === params.containerType;
      const modeMatches = !charge.shippingMode || charge.shippingMode === 'ANY' || charge.shippingMode === params.shippingMode;
      const productMatches = !charge.productName || charge.productName.toLowerCase() === String(params.productName || '').toLowerCase();
      return charge.active !== false && portMatches && containerMatches && modeMatches && productMatches;
    }).map((charge) => {
      const start = charge.effectiveFrom ? new Date(charge.effectiveFrom).getTime() : 0;
      const end = charge.effectiveUntil ? new Date(charge.effectiveUntil).getTime() : Infinity;
      return {
        ...charge,
        currentStatus: start > now ? 'FUTURE' : end < now ? 'EXPIRED' : charge.verificationStatus || 'UNCONFIRMED',
      };
    });
    return ok(config, applicable);
  }
  if (url.endsWith('/ports/charges') && method === 'post') {
    const charge = { id: Date.now(), currentStatus: body.verificationStatus || 'UNCONFIRMED', ...body };
    DEMO_PORT_CHARGES.push(charge);
    return ok(config, charge, 201);
  }
  if (url.includes('/ports/charges/') && method === 'put') {
    const id = Number(url.split('/').pop());
    const index = DEMO_PORT_CHARGES.findIndex((charge) => charge.id === id);
    if (index >= 0) DEMO_PORT_CHARGES[index] = { ...DEMO_PORT_CHARGES[index], ...body, currentStatus: body.verificationStatus || 'UNCONFIRMED' };
    return ok(config, DEMO_PORT_CHARGES[index] || null);
  }
  if (url.includes('/ports/countries') && method === 'get') {
    return ok(config, [
      { id: 1, name: 'India', code: 'IND', currencyCode: 'INR' },
      { id: 2, name: 'United Arab Emirates', code: 'ARE', currencyCode: 'AED' },
    ]);
  }
  if (url.includes('/ports/cities') && method === 'get') {
    const countryId = Number(config.params?.countryId);
    return ok(config, countryId === 2
      ? [{ id: 10, countryId, name: 'Dubai', state: 'Dubai' }]
      : [{ id: 1, countryId, name: 'Mumbai', state: 'Maharashtra' }]);
  }
  if (url.includes('/ports') && method === 'get') return ok(config, DEMO_PORTS);
  if (url.includes('/ports') && method === 'post') {
    const p = { id: Date.now(), countryName: '', cityName: '', active: true, ...body };
    DEMO_PORTS.push(p);
    return ok(config, p, 201);
  }
  if (url.includes('/routes/freight-quotes') && method === 'get') return ok(config, DEMO_QUOTES);
  if (url.includes('/routes/freight-quotes') && method === 'post') {
    const q = { id: Date.now(), ...body };
    DEMO_QUOTES.push(q);
    return ok(config, q, 201);
  }
  if (url.endsWith('/routes') && method === 'post') {
    const origin = DEMO_PORTS.find((p) => p.id === Number(body.originPortId));
    const destination = DEMO_PORTS.find((p) => p.id === Number(body.destinationPortId));
    const route = {
      id: Date.now(),
      originPortId: body.originPortId,
      originPortName: origin?.name || 'Origin',
      destinationPortId: body.destinationPortId,
      destinationPortName: destination?.name || 'Destination',
      transitTimeDays: body.transitTimeDays,
      transitTimeSource: body.transitTimeSource,
      transshipmentRequired: false,
      operational: body.operational !== false,
    };
    DEMO_ROUTES.push(route);
    return ok(config, route, 201);
  }
  if (url.includes('/routes')) return ok(config, DEMO_ROUTES);
  if (url.includes('/subscription-plans/subscription')) return ok(config, demoUser().activeSubscription);
  if (url.includes('/subscription-plans/subscribe')) return ok(config, { ok: true, demo: true });
  if (url.includes('/subscription-plans')) return ok(config, FALLBACK_PLANS);
  if (url.includes('/calculations') && method === 'get') return ok(config, loadCalculations());
  if (url.includes('/calculations') && method === 'post') {
    const calc = computeDemoCalculation(body);
    const all = [calc, ...loadCalculations()];
    try { localStorage.setItem(DEMO_CALCS_KEY, JSON.stringify(all)); } catch { /* ignore */ }
    return ok(config, calc, 201);
  }
  if (url.includes('/calculations') && method === 'delete') return ok(config, { ok: true });
  if (url.includes('/payments')) return ok(config, { ok: true, demo: true });

  return ok(config, []);
}
