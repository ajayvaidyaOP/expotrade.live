import { api } from '@/lib/api';
import type { DocOrder, DocPlan, DocField, DocServiceDetail, DocServiceSummary } from '@/types/documents';

export interface ServicePayload {
  code: string;
  name: string;
  description: string | null;
  category: string | null;
  iconKey: string | null;
  instructions: string | null;
  turnaroundDays: number;
  active: boolean;
  sortOrder: number;
}

export interface PlanPayload {
  name: string;
  description: string | null;
  price: number;
  validityLabel: string | null;
  turnaroundDays: number | null;
  active: boolean;
  sortOrder: number;
}

export interface FieldPayload {
  fieldKey?: string | null;
  label: string;
  fieldType: string;
  required: boolean;
  placeholder: string | null;
  helpText: string | null;
  options: string[];
  sortOrder: number;
  active: boolean;
}

export const documentsService = {
  /* customers */
  list: (): Promise<DocServiceSummary[]> => api.get('/doc-services').then((r) => r.data),
  get: (id: number | string): Promise<DocServiceDetail> => api.get(`/doc-services/${id}`).then((r) => r.data),
  createOrder: (data: {
    serviceId: number;
    planId: number | null;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    answers: Record<string, string>;
  }): Promise<DocOrder> => api.post('/doc-orders', data).then((r) => r.data),
  /** Uploads a customer file; returns the answer value to submit with the order. */
  uploadFile: (file: File): Promise<{ id: number; name: string; size: number; value: string }> => {
    const body = new FormData();
    body.append('file', file);
    return api.post('/doc-files', body, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
  },
  /** Admin: downloads an uploaded file with the login token and saves it. */
  downloadFile: async (id: number, name: string) => {
    const res = await api.get(`/admin/doc-files/${id}`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data as Blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  /** Creates the Razorpay order for an unpaid document order. */
  pay: (orderId: number) => api.post(`/doc-orders/${orderId}/pay`).then((r) => r.data),
  myOrders: (): Promise<DocOrder[]> => api.get('/doc-orders').then((r) => r.data),
  cancelOrder: (orderId: number): Promise<DocOrder> => api.post(`/doc-orders/${orderId}/cancel`).then((r) => r.data),

  /* admin */
  adminList: (): Promise<DocServiceSummary[]> => api.get('/admin/doc-services').then((r) => r.data),
  adminGet: (id: number | string): Promise<DocServiceDetail> => api.get(`/admin/doc-services/${id}`).then((r) => r.data),
  createService: (data: ServicePayload): Promise<DocServiceDetail> => api.post('/admin/doc-services', data).then((r) => r.data),
  updateService: (id: number, data: ServicePayload): Promise<DocServiceDetail> =>
    api.put(`/admin/doc-services/${id}`, data).then((r) => r.data),
  createPlan: (serviceId: number, data: PlanPayload): Promise<DocPlan> =>
    api.post(`/admin/doc-services/${serviceId}/plans`, data).then((r) => r.data),
  updatePlan: (id: number, data: PlanPayload): Promise<DocPlan> => api.put(`/admin/doc-plans/${id}`, data).then((r) => r.data),
  deletePlan: (id: number) => api.delete(`/admin/doc-plans/${id}`).then((r) => r.data),
  createField: (serviceId: number, data: FieldPayload): Promise<DocField> =>
    api.post(`/admin/doc-services/${serviceId}/fields`, data).then((r) => r.data),
  updateField: (id: number, data: FieldPayload): Promise<DocField> => api.put(`/admin/doc-fields/${id}`, data).then((r) => r.data),
  deleteField: (id: number) => api.delete(`/admin/doc-fields/${id}`).then((r) => r.data),
  adminOrders: (status?: string): Promise<DocOrder[]> =>
    api.get('/admin/doc-orders', { params: status && status !== 'ALL' ? { status } : undefined }).then((r) => r.data),
  updateOrderStatus: (id: number, data: { status: string; supportNotes: string | null }): Promise<DocOrder> =>
    api.patch(`/admin/doc-orders/${id}/status`, data).then((r) => r.data),
};
