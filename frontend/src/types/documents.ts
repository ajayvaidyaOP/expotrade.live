/** Export Documentation Services (IEC, DSC, ICEGATE, APEDA ...). Prices are in INR rupees. */

export type DocFieldType = 'TEXT' | 'TEXTAREA' | 'NUMBER' | 'EMAIL' | 'PHONE' | 'DATE' | 'SELECT' | 'FILE';

export type DocOrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REFUNDED';

export interface DocPlan {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  validityLabel?: string | null;
  turnaroundDays?: number | null;
  active: boolean;
  sortOrder: number;
}

export interface DocField {
  id: number;
  fieldKey: string;
  label: string;
  fieldType: DocFieldType;
  required: boolean;
  placeholder?: string | null;
  helpText?: string | null;
  options: string[];
  sortOrder: number;
  active: boolean;
}

export interface DocServiceSummary {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  category?: string | null;
  iconKey?: string | null;
  turnaroundDays: number;
  active: boolean;
  sortOrder: number;
  startingPrice?: number | null;
  planCount: number;
}

export interface DocServiceDetail {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  category?: string | null;
  iconKey?: string | null;
  instructions?: string | null;
  turnaroundDays: number;
  active: boolean;
  sortOrder: number;
  plans: DocPlan[];
  fields: DocField[];
}

export interface DocAnswer {
  key: string;
  label: string;
  value: string;
}

export interface DocOrder {
  id: number;
  orderNo: string;
  serviceId: number;
  serviceName: string;
  planId?: number | null;
  planName?: string | null;
  amount: number;
  currency: string;
  status: DocOrderStatus;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  answers: DocAnswer[];
  turnaroundDays: number;
  createdAt: string;
  paidAt?: string | null;
  expectedDeliveryDate?: string | null;
  completedAt?: string | null;
  supportNotes?: string | null;
  /** Admin view only. */
  customerEmail?: string | null;
  customerName?: string | null;
}
