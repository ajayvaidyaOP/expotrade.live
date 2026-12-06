import { api } from '@/lib/api';

export const marketsService = {
  /** Destination countries the calculator offers, with VAT / commission defaults. */
  listDestinations: () => api.get('/markets/destinations').then((r) => r.data),
  listDestinationsAdmin: () => api.get('/markets/destinations/admin').then((r) => r.data),
  updateDestination: (countryId: number, data: any) =>
    api.put(`/markets/destinations/${countryId}`, data).then((r) => r.data),
  /** Every product, flagged with whether this country trades it (admin). */
  listCountryProducts: (countryId: number) =>
    api.get(`/markets/destinations/${countryId}/products`).then((r) => r.data),
  /** Replace the products this country trades (admin). */
  setCountryProducts: (countryId: number, productIds: number[]) =>
    api.put(`/markets/destinations/${countryId}/products`, { productIds }).then((r) => r.data),
  /** Admin: add / edit a country and manage its cities. */
  createCountry: (data: any) => api.post('/admin/geo/countries', data).then((r) => r.data),
  updateCountry: (id: number, data: any) => api.put(`/admin/geo/countries/${id}`, data).then((r) => r.data),
  listCities: (countryId: number) => api.get(`/admin/geo/countries/${countryId}/cities`).then((r) => r.data),
  addCity: (countryId: number, data: { name: string; state?: string | null }) =>
    api.post(`/admin/geo/countries/${countryId}/cities`, data).then((r) => r.data),
  updateCity: (id: number, data: { name: string; state?: string | null }) =>
    api.put(`/admin/geo/cities/${id}`, data).then((r) => r.data),
  deleteCity: (id: number) => api.delete(`/admin/geo/cities/${id}`).then((r) => r.data),
  /** Latest "1 unit = N INR" rate per currency. */
  listExchangeRates: () => api.get('/markets/exchange-rates').then((r) => r.data),
  listExchangeRateHistory: () => api.get('/markets/exchange-rates/history').then((r) => r.data),
  addExchangeRate: (data: { currency: string; inrPerUnit: number; source?: string }) =>
    api.post('/markets/exchange-rates', data).then((r) => r.data),
};
