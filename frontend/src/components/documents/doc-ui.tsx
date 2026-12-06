import {
  Anchor,
  BadgeCheck,
  Building2,
  FilePenLine,
  FileText,
  KeyRound,
  Landmark,
  Leaf,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { DocOrderStatus } from '@/types/documents';

export const DOC_ICONS: Record<string, LucideIcon> = {
  badge: BadgeCheck,
  pencil: FilePenLine,
  key: KeyRound,
  landmark: Landmark,
  building: Building2,
  wallet: Wallet,
  file: FileText,
  leaf: Leaf,
  anchor: Anchor,
  shield: ShieldCheck,
};

export const ICON_OPTIONS = Object.keys(DOC_ICONS);

export function DocIcon({ iconKey, className }: { iconKey?: string | null; className?: string }) {
  const Icon = (iconKey && DOC_ICONS[iconKey]) || FileText;
  return <Icon className={className} strokeWidth={1.8} />;
}

type BadgeVariant = 'soft' | 'warn' | 'success' | 'danger' | 'outline';

export const ORDER_STATUS: Record<DocOrderStatus, { label: string; badge: BadgeVariant; hint: string }> = {
  PENDING_PAYMENT: { label: 'Payment pending', badge: 'warn', hint: 'Complete the payment so our team can start.' },
  PAID: { label: 'Received', badge: 'soft', hint: 'Payment confirmed. Our team will start soon.' },
  IN_PROGRESS: { label: 'In progress', badge: 'soft', hint: 'Our team is registering your document.' },
  COMPLETED: { label: 'Completed', badge: 'success', hint: 'Your document was sent to your email.' },
  CANCELLED: { label: 'Cancelled', badge: 'outline', hint: 'This order was cancelled.' },
  REFUNDED: { label: 'Refunded', badge: 'danger', hint: 'The payment was refunded.' },
};

export const FIELD_TYPES: Array<{ value: string; label: string }> = [
  { value: 'TEXT', label: 'Short text' },
  { value: 'TEXTAREA', label: 'Long text' },
  { value: 'NUMBER', label: 'Number' },
  { value: 'EMAIL', label: 'Email' },
  { value: 'PHONE', label: 'Phone' },
  { value: 'DATE', label: 'Date' },
  { value: 'SELECT', label: 'Dropdown' },
  { value: 'FILE', label: 'File upload (PDF / JPG / PNG)' },
];

/** A FILE answer is stored as "file:<id>|<file name>". */
export function parseFileAnswer(value: string): { id: number; name: string } | null {
  const m = /^file:(\d+)\|(.+)$/.exec(value || '');
  return m ? { id: Number(m[1]), name: m[2] } : null;
}

/** Ready-made choices in the Add document form: what the customer must give us. */
export const DOCUMENT_PRESETS: Array<{ key: string; label: string; type: 'FILE' | 'TEXT' | 'DATE' | 'PHONE' | 'EMAIL' }> = [
  { key: 'pan_card', label: 'PAN card copy', type: 'FILE' },
  { key: 'aadhaar_card', label: 'Aadhaar card copy', type: 'FILE' },
  { key: 'passport_photo', label: 'Passport size photo', type: 'FILE' },
  { key: 'signature', label: 'Signature scan', type: 'FILE' },
  { key: 'gst_certificate', label: 'GST certificate', type: 'FILE' },
  { key: 'cancelled_cheque', label: 'Cancelled cheque', type: 'FILE' },
  { key: 'address_proof', label: 'Address proof of business', type: 'FILE' },
  { key: 'incorporation_certificate', label: 'Incorporation / registration certificate', type: 'FILE' },
  { key: 'applicant_name', label: 'Applicant / firm name', type: 'TEXT' },
  { key: 'pan_number', label: 'PAN number', type: 'TEXT' },
  { key: 'gst_number', label: 'GST number', type: 'TEXT' },
  { key: 'date_of_birth', label: 'Date of birth / incorporation', type: 'DATE' },
];

export const rupees = (value?: number | null) =>
  value === undefined || value === null ? '—' : `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
