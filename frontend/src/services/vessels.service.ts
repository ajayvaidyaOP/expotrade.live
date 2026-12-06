import { api } from '@/lib/api';

export const vesselsService = {
  /** Sailings a customer can still book (active, not cancelled, ETD in the future). */
  listBookable: (params?: { originPortId?: number; destinationPortId?: number }) =>
    api.get('/vessels', { params }).then((r) => r.data),
  /** Admin: every sailing, including past, sailed and cancelled. */
  listAdmin: () => api.get('/vessels/admin').then((r) => r.data),
  create: (data: any) => api.post('/vessels', data).then((r) => r.data),
  update: (id: number, data: any) => api.put(`/vessels/${id}`, data).then((r) => r.data),
};
