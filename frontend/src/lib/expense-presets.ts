/**
 * Default export cost heads (India → destination market).
 *
 * These are editable starting points, NOT official rates. They follow a
 * typical reefer consignment out of JNPA / Nhava Sheva and are meant to be
 * replaced with the user's own quotations — or, where the admin has published
 * a verified figure (CHA, port charges, vessel freight, VAT), with that.
 *
 * Destination-side lines use the currency code 'DEST', which always means
 * "the currency of the selected destination market", so switching the market
 * from Dubai to Riyadh re-denominates them automatically.
 */
import { DEFAULT_FX, type CostLine } from './export-calc';

/** Illustrative destination-side amounts, expressed in AED at DEFAULT_FX. */
const SAMPLE_DEST_AED: Record<string, number> = {
  destination_handling: 850,
  bank_charges: 250,
};

/** Sample amount for a destination-side line in the given market (rounded to 10). */
export function sampleDestAmount(lineId: string, fx: number): number {
  const aed = SAMPLE_DEST_AED[lineId] ?? 0;
  if (!aed) return 0;
  if (!(fx > 0) || Math.abs(fx - DEFAULT_FX) < 1e-9) return aed;
  return Math.max(0, Math.round((aed * (fx / DEFAULT_FX)) / 10) * 10);
}

export const SAMPLE_DEST_LINE_IDS = Object.keys(SAMPLE_DEST_AED);

export const DEFAULT_COST_LINES: CostLine[] = [
  {
    id: 'packing',
    name: 'Packing material & labour',
    category: 'PACKING',
    group: 'ORIGIN',
    mode: 'amount',
    basis: 'box',
    currency: 'INR',
    amount: 55,
    enabled: true,
    note: 'Cartons, liners, labels, grading and packing labour.',
  },
  {
    id: 'inland',
    name: 'Inland transport (packhouse → port)',
    category: 'INLAND_TRANSPORT',
    group: 'ORIGIN',
    mode: 'amount',
    basis: 'shipment',
    currency: 'INR',
    amount: 22000,
    enabled: true,
    note: 'One reefer truck, loading and unloading included.',
  },
  {
    id: 'origin_port',
    name: 'Port handling & THC (origin)',
    category: 'PORT_HANDLING',
    group: 'ORIGIN',
    mode: 'amount',
    basis: 'shipment',
    currency: 'INR',
    amount: 14500,
    enabled: true,
    note: 'Terminal handling, lift-on/lift-off and port charges.',
  },
  {
    id: 'cha',
    name: 'Customs clearance & CHA (India)',
    category: 'CHA',
    group: 'ORIGIN',
    mode: 'amount',
    basis: 'shipment',
    currency: 'INR',
    amount: 9000,
    enabled: true,
    note: 'Shipping bill, CHA fee, documentation and inspection.',
  },
  {
    id: 'ocean_freight',
    name: 'Ocean freight (reefer)',
    category: 'OCEAN_FREIGHT',
    group: 'FREIGHT',
    mode: 'amount',
    basis: 'shipment',
    currency: 'INR',
    amount: 125000,
    enabled: true,
    note: 'One 40ft reefer. Select a vessel to use the admin-published freight.',
  },
  {
    id: 'insurance',
    name: 'Marine cargo insurance',
    category: 'INSURANCE',
    group: 'FREIGHT',
    mode: 'percent',
    percent: 0.35,
    percentBase: 'purchase',
    enabled: true,
    note: 'Typically 0.3–0.5% of cargo value.',
  },
  {
    id: 'cha_dest',
    name: 'Customs clearance & CHA (destination)',
    category: 'CHA',
    group: 'DESTINATION',
    mode: 'amount',
    basis: 'shipment',
    currency: 'DEST',
    amount: 0,
    enabled: false,
    note: 'Clearing agent / customs broker at the destination port.',
  },
  {
    id: 'destination_handling',
    name: 'Destination port handling & delivery',
    category: 'DESTINATION_HANDLING',
    group: 'DESTINATION',
    mode: 'amount',
    basis: 'shipment',
    currency: 'DEST',
    amount: SAMPLE_DEST_AED.destination_handling,
    enabled: true,
    note: 'Terminal handling and delivery to the buyer or market.',
  },
  {
    id: 'customs_duty',
    name: 'Customs duty (if applicable)',
    category: 'DUTY',
    group: 'COMMISSION_TAX',
    mode: 'percent',
    percent: 5,
    percentBase: 'purchase',
    enabled: false,
    note: 'Fresh produce is often exempt — enable only if your HS code attracts duty.',
  },
  {
    id: 'vat',
    name: 'Import VAT / GST (destination)',
    category: 'VAT',
    group: 'COMMISSION_TAX',
    mode: 'percent',
    percent: 5,
    percentBase: 'cif',
    enabled: true,
    note: 'Charged on import value (goods + freight + insurance + duty). Switch off if your buyer reclaims it.',
  },
  {
    id: 'market_commission',
    name: 'Selling commission (market agent)',
    category: 'COMMISSION',
    group: 'COMMISSION_TAX',
    mode: 'percent',
    percent: 5,
    percentBase: 'revenue',
    enabled: true,
    note: 'Paid to the commission agent on sale value.',
  },
  {
    id: 'bank_charges',
    name: 'Bank & remittance charges',
    category: 'BANK_CHARGES',
    group: 'COMMISSION_TAX',
    mode: 'amount',
    basis: 'shipment',
    currency: 'DEST',
    amount: SAMPLE_DEST_AED.bank_charges,
    enabled: true,
    note: 'Document collection, SWIFT and FX margin.',
  },
];

/**
 * Fresh list of starting cost lines for a destination market.
 * `vatPercent` / `commissionPercent` come from the admin-managed market.
 */
export function defaultCostLines(opts?: {
  fx?: number;
  vatPercent?: number | null;
  commissionPercent?: number | null;
}): CostLine[] {
  const fx = opts?.fx ?? DEFAULT_FX;
  return DEFAULT_COST_LINES.map((line) => {
    const copy = { ...line };
    if (copy.id in SAMPLE_DEST_AED) copy.amount = sampleDestAmount(copy.id, fx);
    if (copy.id === 'vat' && opts?.vatPercent !== undefined) {
      copy.percent = Number(opts.vatPercent ?? 0);
      copy.enabled = Number(opts.vatPercent ?? 0) > 0;
    }
    if (copy.id === 'market_commission' && opts?.commissionPercent !== undefined) {
      copy.percent = Number(opts.commissionPercent ?? 0);
      copy.enabled = Number(opts.commissionPercent ?? 0) > 0;
    }
    return copy;
  });
}

/** Handy examples for the empty state / quick presets (sell prices are AED samples). */
export const PRODUCT_PRESETS = [
  { product: 'Pomegranate', variety: 'Wonderful', grade: 'Grade A', costPerBox: 450, sellPerBox: 42.5, kgPerBox: 5 },
  { product: 'Green Chilli', variety: 'G4', grade: 'Export grade', costPerBox: 180, sellPerBox: 18.75, kgPerBox: 4 },
  { product: 'Banana', variety: 'Robusta', grade: 'Premium', costPerBox: 320, sellPerBox: 31, kgPerBox: 13 },
  { product: 'Mango', variety: 'Alphonso', grade: 'Premium', costPerBox: 1100, sellPerBox: 96, kgPerBox: 3.5 },
  { product: 'Grapes', variety: 'Thompson Seedless', grade: 'Export grade', costPerBox: 380, sellPerBox: 38.25, kgPerBox: 4.5 },
  { product: 'Onion', variety: 'Red 55mm+', grade: 'Grade A', costPerBox: 475, sellPerBox: 55, kgPerBox: 25 },
];
