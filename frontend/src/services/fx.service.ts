import { api } from '@/lib/api';

export const fxService = {
  /** Latest admin-published rate per currency pair. 1 `fromCurrency` = `rate` `toCurrency`. */
  listCurrent: () => api.get('/fx').then((r) => r.data),
  history: (from: string, to: string) => api.get('/fx/history', { params: { from, to } }).then((r) => r.data),
  publish: (data: { fromCurrency: string; toCurrency: string; rate: number; source?: string }) =>
    api.post('/fx', data).then((r) => r.data),
};

export interface FxRate {
  id?: number;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  effectiveDate?: string;
  source?: string;
  approved?: boolean;
}

/** 1 INR in `currency`, from the current admin rates (direct INR→X, else the inverse of X→INR). */
export function inrTo(rates: FxRate[], currency: string): number | null {
  const code = currency.toUpperCase();
  if (code === 'INR') return 1;
  const direct = rates.find((r) => r.fromCurrency === 'INR' && r.toCurrency === code);
  if (direct && Number(direct.rate) > 0) return Number(direct.rate);
  const inverse = rates.find((r) => r.fromCurrency === code && r.toCurrency === 'INR');
  if (inverse && Number(inverse.rate) > 0) return 1 / Number(inverse.rate);
  return null;
}

/** INR value of ONE unit of every foreign currency the admin has a rate for, e.g. { USD: 88.07 }. */
export function foreignRatesToInr(rates: FxRate[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rates) {
    if (r.toCurrency === 'INR' && Number(r.rate) > 0) out[r.fromCurrency] = Number(r.rate);
  }
  for (const r of rates) {
    if (r.fromCurrency === 'INR' && Number(r.rate) > 0 && !out[r.toCurrency]) out[r.toCurrency] = 1 / Number(r.rate);
  }
  return out;
}
