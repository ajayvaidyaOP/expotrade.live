'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, FileText, Info, Loader2, Lock, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { FormField } from '@/components/layout/AuthLayout';
import { DocIcon, rupees } from '@/components/documents/doc-ui';
import { documentsService } from '@/services/documents.service';
import { payDocumentOrder } from '@/lib/razorpay';
import { apiError, getAuth } from '@/lib/api';
import { isDemoMode } from '@/lib/demo';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { DocField } from '@/types/documents';
import { parseFileAnswer } from '@/components/documents/doc-ui';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE = /^[+0-9][0-9 ()-]{6,19}$/;

function checkField(field: DocField, raw: string): string | null {
  const value = raw.trim();
  if (!value) return field.required ? `${field.label} is required.` : null;
  if (field.fieldType === 'FILE') return parseFileAnswer(value) ? null : `Upload ${field.label}.`;
  if (field.fieldType === 'NUMBER' && !/^-?[0-9]+([.][0-9]+)?$/.test(value)) return `${field.label} must be a number.`;
  if (field.fieldType === 'EMAIL' && !EMAIL.test(value)) return `${field.label} must be a valid email.`;
  if (field.fieldType === 'PHONE' && !PHONE.test(value)) return `${field.label} must be a valid phone number.`;
  if (value.length > 2000) return `${field.label} is too long.`;
  return null;
}

/** Order form: plan → details the admin asked for → pay. */
export default function DocumentOrderForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const serviceQ = useQuery({ queryKey: ['doc-service', id], queryFn: () => documentsService.get(id!), enabled: Boolean(id) });
  const service = serviceQ.data;

  const user = getAuth().user;
  const [planId, setPlanId] = React.useState<number | null>(null);
  const [contact, setContact] = React.useState({
    name: [user?.firstName, user?.lastName].filter(Boolean).join(' '),
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const [uploading, setUploading] = React.useState<string | null>(null);

  const upload = async (key: string, file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrors((c) => ({ ...c, [key]: 'The file is too large. Maximum size is 5 MB.' }));
      return;
    }
    setUploading(key);
    try {
      const saved = await documentsService.uploadFile(file);
      setAnswers((c) => ({ ...c, [key]: saved.value }));
      setErrors((c) => { const n = { ...c }; delete n[key]; return n; });
    } catch (e) {
      setErrors((c) => ({ ...c, [key]: apiError(e, 'Could not upload the file. Please try again.') }));
    } finally {
      setUploading(null);
    }
  };

  React.useEffect(() => {
    if (service && planId === null && service.plans.length > 0) setPlanId(service.plans[0].id);
  }, [service, planId]);

  const plan = service?.plans.find((p) => p.id === planId) || null;
  const setAnswer = (key: string, value: string) => setAnswers((c) => ({ ...c, [key]: value }));

  const validate = (): Record<string, string> => {
    const next: Record<string, string> = {};
    if (!contact.name.trim()) next.contactName = 'Enter your name.';
    if (!EMAIL.test(contact.email.trim())) next.contactEmail = 'Enter a valid email address.';
    if (!PHONE.test(contact.phone.trim())) next.contactPhone = 'Enter a valid mobile number.';
    for (const field of service?.fields || []) {
      const problem = checkField(field, answers[field.fieldKey] || '');
      if (problem) next[field.fieldKey] = problem;
    }
    return next;
  };

  const submit = async () => {
    if (!service) return;
    if (isDemoMode()) {
      toast({ title: 'Demo mode', description: 'Orders and payments are disabled in the demo.' });
      return;
    }
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast({ title: 'Please check the form', description: 'Some details are missing or not valid.', variant: 'destructive' });
      document.querySelector('[data-field-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!plan) {
      toast({ title: 'Choose a plan', variant: 'destructive' });
      return;
    }

    setBusy(true);
    let order;
    try {
      order = await documentsService.createOrder({
        serviceId: service.id,
        planId: plan.id,
        contactName: contact.name.trim(),
        contactEmail: contact.email.trim(),
        contactPhone: contact.phone.trim(),
        answers,
      });
    } catch (e) {
      setBusy(false);
      toast({ title: 'Could not place the order', description: apiError(e, 'Please check the details and try again.'), variant: 'destructive' });
      return;
    }

    try {
      const result = await payDocumentOrder(order);
      await queryClient.invalidateQueries({ queryKey: ['doc-orders'] });
      if (result === 'paid') {
        toast({
          title: 'Payment received',
          description: `Order ${order.orderNo} is with our team. We will email your document in about ${order.turnaroundDays} working days.`,
          variant: 'success',
        });
      } else {
        toast({ title: 'Order saved', description: 'Your details are saved. Pay from My orders whenever you are ready.' });
      }
      navigate('/documents/orders');
    } catch (e) {
      // The order exists and can be paid again from My orders.
      toast({
        title: 'Payment not completed',
        description: apiError(e, 'No order was lost. You can pay again from My orders.'),
        variant: 'destructive',
      });
      navigate('/documents/orders');
    } finally {
      setBusy(false);
    }
  };

  if (serviceQ.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }
  if (serviceQ.isError || !service) {
    return (
      <EmptyState
        icon={FileText}
        title="This document is not available"
        description={
          serviceQ.isError
            ? `${apiError(serviceQ.error, 'Could not load this document.')} (If this keeps happening, check the backend console in Eclipse.)`
            : 'It may have been switched off. Please choose another document.'
        }
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => serviceQ.refetch()}>Try again</Button>
            <Button asChild><Link to="/documents">Back to documents</Link></Button>
          </div>
        }
      />
    );
  }

  const fieldError = (key: string) => errors[key];
  const errAttr = (key: string) => (errors[key] ? { 'data-field-error': 'true' } : {});

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <Link to="/documents" className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> All documents
        </Link>
        <PageHeader eyebrow={service.category || 'Export documentation'} title={service.name} description={service.description || undefined} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          {service.instructions && (
            <div className="flex gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3.5 text-[13.5px] leading-relaxed text-brand-900 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-100">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{service.instructions}</p>
            </div>
          )}

          {service.plans.length > 1 && (
            <Card>
              <CardHeader><CardTitle className="text-base">1. Choose a plan</CardTitle></CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {service.plans.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={planId === p.id}
                    onClick={() => setPlanId(p.id)}
                    className={cn(
                      'rounded-xl border-2 p-4 text-left transition-all',
                      planId === p.id ? 'border-brand-600 bg-brand-50 dark:bg-brand-950/50' : 'border-border hover:border-brand-300'
                    )}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-[15px] font-bold">{p.name}</span>
                      {planId === p.id && <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-600" />}
                    </span>
                    <span className="mt-1 block text-xl font-extrabold text-brand-700 dark:text-brand-300">{rupees(p.price)}</span>
                    {p.description && <span className="mt-1 block text-[12.5px] text-muted-foreground">{p.description}</span>}
                    <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] font-semibold text-muted-foreground">
                      {p.validityLabel && <span>Valid: {p.validityLabel}</span>}
                      <span>{p.turnaroundDays ?? service.turnaroundDays} working days</span>
                    </span>
                  </button>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{service.plans.length > 1 ? '2. ' : '1. '}Your contact details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3.5 sm:grid-cols-2">
              <FormField label="Full name" htmlFor="c-name" error={fieldError('contactName')} className="sm:col-span-2">
                <Input id="c-name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} {...errAttr('contactName')} />
              </FormField>
              <FormField label="Email" htmlFor="c-email" error={fieldError('contactEmail')} hint="The finished document is sent here.">
                <Input id="c-email" type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} {...errAttr('contactEmail')} />
              </FormField>
              <FormField label="Mobile number" htmlFor="c-phone" error={fieldError('contactPhone')}>
                <Input id="c-phone" type="tel" inputMode="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} {...errAttr('contactPhone')} />
              </FormField>
            </CardContent>
          </Card>

          {service.fields.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{service.plans.length > 1 ? '3. ' : '2. '}Details for this document</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3.5 sm:grid-cols-2">
                {service.fields.map((field) => {
                  const inputId = `f-${field.fieldKey}`;
                  const value = answers[field.fieldKey] || '';
                  const label = field.required ? field.label : `${field.label} (optional)`;
                  const wide = field.fieldType === 'TEXTAREA' ? 'sm:col-span-2' : undefined;
                  return (
                    <FormField key={field.id} label={label} htmlFor={inputId} error={fieldError(field.fieldKey)} hint={field.helpText || undefined} className={wide}>
                      {field.fieldType === 'FILE' ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <label
                            htmlFor={inputId}
                            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-input bg-background px-3.5 text-sm font-semibold hover:bg-accent"
                          >
                            {uploading === field.fieldKey ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                            {parseFileAnswer(value) ? 'Replace file' : 'Choose file'}
                          </label>
                          <input
                            id={inputId}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                            className="sr-only"
                            onChange={(e) => { void upload(field.fieldKey, e.target.files?.[0]); e.target.value = ''; }}
                          />
                          {parseFileAnswer(value) && (
                            <span className="inline-flex max-w-full items-center gap-1.5 text-[13px] font-semibold text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="h-4 w-4 shrink-0" /> <span className="truncate">{parseFileAnswer(value)!.name}</span>
                            </span>
                          )}
                        </div>
                      ) : field.fieldType === 'TEXTAREA' ? (
                        <Textarea id={inputId} rows={3} value={value} placeholder={field.placeholder || undefined} onChange={(e) => setAnswer(field.fieldKey, e.target.value)} {...errAttr(field.fieldKey)} />
                      ) : field.fieldType === 'SELECT' ? (
                        <Select value={value || undefined} onValueChange={(v) => setAnswer(field.fieldKey, v)}>
                          <SelectTrigger id={inputId} aria-label={field.label} {...errAttr(field.fieldKey)}><SelectValue placeholder="Select" /></SelectTrigger>
                          <SelectContent>
                            {field.options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          id={inputId}
                          type={field.fieldType === 'DATE' ? 'date' : field.fieldType === 'EMAIL' ? 'email' : field.fieldType === 'PHONE' ? 'tel' : 'text'}
                          inputMode={field.fieldType === 'NUMBER' ? 'decimal' : undefined}
                          value={value}
                          placeholder={field.placeholder || undefined}
                          onChange={(e) => setAnswer(field.fieldKey, e.target.value)}
                          {...errAttr(field.fieldKey)}
                        />
                      )}
                    </FormField>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                  <DocIcon iconKey={service.iconKey} className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-bold">{service.name}</p>
                  <p className="text-[12.5px] text-muted-foreground">{plan?.name || 'No plan available'}</p>
                </div>
              </div>
              <div className="flex items-baseline justify-between border-t border-border pt-4">
                <span className="text-sm font-semibold text-muted-foreground">Total</span>
                <span className="text-2xl font-extrabold">{rupees(plan?.price)}</span>
              </div>
              <p className="flex items-start gap-2 text-[12.5px] text-muted-foreground">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Emailed to you in about {plan?.turnaroundDays ?? service.turnaroundDays} working days after payment.
              </p>
              <Button type="button" size="lg" className="w-full" onClick={submit} disabled={busy || !plan || uploading !== null}>
                {busy ? <><Loader2 className="h-5 w-5 animate-spin" /> Please wait…</> : <><Lock className="h-4 w-4" /> Submit & pay {rupees(plan?.price)}</>}
              </Button>
              <p className="text-center text-[11.5px] text-muted-foreground">Secure payment by Razorpay. The price is confirmed on our server.</p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
