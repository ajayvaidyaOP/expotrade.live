'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, ListChecks, Loader2, Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { FormField } from '@/components/layout/AuthLayout';
import { FIELD_TYPES, ICON_OPTIONS, rupees } from '@/components/documents/doc-ui';
import { documentsService } from '@/services/documents.service';
import { apiError } from '@/lib/api';
import { toast } from '@/hooks/use-toast';
import type { DocField, DocPlan, DocServiceDetail } from '@/types/documents';

const errorBox = 'rounded-xl bg-red-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300';

export default function AdminDocumentEditor() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const detailQ = useQuery({ queryKey: ['doc-service-admin', id], queryFn: () => documentsService.adminGet(id!), enabled: Boolean(id) });
  const service = detailQ.data;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['doc-service-admin', id] });
    queryClient.invalidateQueries({ queryKey: ['doc-services-admin'] });
    queryClient.invalidateQueries({ queryKey: ['doc-services'] });
    queryClient.invalidateQueries({ queryKey: ['doc-service', id] });
  };

  if (detailQ.isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  if (detailQ.isError || !service) {
    return <EmptyState icon={FileText} title="Document not found" action={<Button asChild><Link to="/admin/documents">Back</Link></Button>} />;
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <Link to="/admin/documents" className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> All documents
        </Link>
        <PageHeader
          eyebrow="Document Services"
          title={service.name}
          description={service.active ? 'Visible to customers.' : 'Hidden from customers. Switch it on in Details when it is ready.'}
          actions={<Button asChild variant="outline"><Link to={`/documents/${service.id}`}>Preview customer form</Link></Button>}
        />
      </div>

      <Tabs defaultValue="plans">
        <TabsList>
          <TabsTrigger value="plans"><Tags className="h-4 w-4" /> Plans & prices</TabsTrigger>
          <TabsTrigger value="fields"><ListChecks className="h-4 w-4" /> Form fields</TabsTrigger>
          <TabsTrigger value="details"><FileText className="h-4 w-4" /> Details</TabsTrigger>
        </TabsList>
        <TabsContent value="plans" className="mt-4"><PlansTab service={service} onChanged={refresh} /></TabsContent>
        <TabsContent value="fields" className="mt-4"><FieldsTab service={service} onChanged={refresh} /></TabsContent>
        <TabsContent value="details" className="mt-4"><DetailsTab service={service} onChanged={refresh} /></TabsContent>
      </Tabs>
    </div>
  );
}

/* ------------------------------------------------------------------ details */

function DetailsTab({ service, onChanged }: { service: DocServiceDetail; onChanged: () => void }) {
  const [form, setForm] = React.useState(() => toForm(service));
  const [error, setError] = React.useState('');
  React.useEffect(() => setForm(toForm(service)), [service]);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((c) => ({ ...c, [key]: value }));

  const save = useMutation({
    mutationFn: () =>
      documentsService.updateService(service.id, {
        code: form.code.trim(),
        name: form.name.trim(),
        description: form.description.trim() || null,
        category: form.category.trim() || null,
        iconKey: form.iconKey || null,
        instructions: form.instructions.trim() || null,
        turnaroundDays: Number(form.turnaroundDays) || 0,
        active: form.active,
        sortOrder: Number(form.sortOrder) || 0,
      }),
    onSuccess: () => {
      toast({ title: 'Saved', description: 'The document was updated.', variant: 'success' });
      onChanged();
    },
    onError: (e) => setError(apiError(e, 'Could not save.')),
  });

  const submit = () => {
    if (!form.name.trim()) return setError('Enter the document name.');
    if (!form.code.trim()) return setError('Enter a code.');
    setError('');
    save.mutate();
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-3">
          <span>
            <span className="block text-[13.5px] font-bold">Visible to customers</span>
            <span className="block text-[12px] text-muted-foreground">Needs at least one active plan to appear on the customer screen.</span>
          </span>
          <Switch checked={form.active} onCheckedChange={(v) => set('active', v)} label="Visible to customers" />
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label="Document name" htmlFor="e-name"><Input id="e-name" value={form.name} onChange={(e) => set('name', e.target.value)} /></FormField>
          <FormField label="Code" htmlFor="e-code"><Input id="e-code" value={form.code} onChange={(e) => set('code', e.target.value)} /></FormField>
          <FormField label="Category" htmlFor="e-cat" hint="Groups documents on the customer screen, e.g. Registration"><Input id="e-cat" value={form.category} onChange={(e) => set('category', e.target.value)} /></FormField>
          <FormField label="Icon">
            <Select value={form.iconKey || 'file'} onValueChange={(v) => set('iconKey', v)}>
              <SelectTrigger aria-label="Icon"><SelectValue /></SelectTrigger>
              <SelectContent>
                {ICON_OPTIONS.map((key) => (
                  <SelectItem key={key} value={key}>{key}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Working days to deliver" htmlFor="e-days" hint="Default. A plan can override it."><Input id="e-days" type="number" min={0} value={form.turnaroundDays} onChange={(e) => set('turnaroundDays', e.target.value)} /></FormField>
          <FormField label="Order on screen" htmlFor="e-sort" hint="Smaller numbers come first."><Input id="e-sort" type="number" value={form.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} /></FormField>
          <FormField label="Short description" htmlFor="e-desc" className="sm:col-span-2"><Textarea id="e-desc" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} /></FormField>
          <FormField label="Instructions shown on the form" htmlFor="e-ins" hint="For example the papers the customer should keep ready." className="sm:col-span-2"><Textarea id="e-ins" rows={4} value={form.instructions} onChange={(e) => set('instructions', e.target.value)} /></FormField>
        </div>
        {error && <p role="alert" className={errorBox}>{error}</p>}
        <div className="flex justify-end">
          <Button type="button" onClick={submit} disabled={save.isPending}>
            {save.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : 'Save details'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function toForm(s: DocServiceDetail) {
  return {
    code: s.code,
    name: s.name,
    category: s.category || '',
    iconKey: s.iconKey || 'file',
    description: s.description || '',
    instructions: s.instructions || '',
    turnaroundDays: String(s.turnaroundDays),
    sortOrder: String(s.sortOrder),
    active: s.active,
  };
}

/* -------------------------------------------------------------------- plans */

const EMPTY_PLAN = { name: '', description: '', price: '', validityLabel: '', turnaroundDays: '', sortOrder: '10', active: true };

function PlansTab({ service, onChanged }: { service: DocServiceDetail; onChanged: () => void }) {
  const [editing, setEditing] = React.useState<DocPlan | null>(null);
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState(EMPTY_PLAN);
  const [error, setError] = React.useState('');
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((c) => ({ ...c, [key]: value }));

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY_PLAN, sortOrder: String((service.plans.length + 1) * 10) });
    setError('');
    setOpen(true);
  };
  const openEdit = (p: DocPlan) => {
    setEditing(p);
    setForm({
      name: p.name, description: p.description || '', price: String(p.price), validityLabel: p.validityLabel || '',
      turnaroundDays: p.turnaroundDays != null ? String(p.turnaroundDays) : '', sortOrder: String(p.sortOrder), active: p.active,
    });
    setError('');
    setOpen(true);
  };

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        price: Number(form.price),
        validityLabel: form.validityLabel.trim() || null,
        turnaroundDays: form.turnaroundDays.trim() === '' ? null : Number(form.turnaroundDays),
        active: form.active,
        sortOrder: Number(form.sortOrder) || 0,
      };
      return editing ? documentsService.updatePlan(editing.id, payload) : documentsService.createPlan(service.id, payload);
    },
    onSuccess: () => {
      toast({ title: editing ? 'Plan updated' : 'Plan added', variant: 'success' });
      setOpen(false);
      onChanged();
    },
    onError: (e) => setError(apiError(e, 'Could not save the plan.')),
  });

  const remove = useMutation({
    mutationFn: (id: number) => documentsService.deletePlan(id),
    onSuccess: () => { toast({ title: 'Plan deleted', description: 'Existing orders keep their price.' }); onChanged(); },
    onError: (e) => toast({ title: 'Could not delete', description: apiError(e, 'Try again.'), variant: 'destructive' }),
  });

  const submit = () => {
    if (!form.name.trim()) return setError('Enter the plan name.');
    if (!(Number(form.price) >= 1)) return setError('Enter a price of at least ₹1.');
    setError('');
    save.mutate();
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Plans & prices (INR)</CardTitle>
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4" /> Add plan</Button>
      </CardHeader>
      <CardContent className="p-0 sm:p-0">
        {service.plans.length === 0 ? (
          <EmptyState icon={Tags} title="No plans yet" description="Customers can only order a document that has an active plan." action={<Button onClick={openNew}><Plus className="h-4 w-4" /> Add plan</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plan</TableHead><TableHead>Price</TableHead><TableHead>Valid for</TableHead><TableHead>Days</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {service.plans.map((p) => (
                  <TableRow key={p.id} className={p.active ? undefined : 'opacity-60'}>
                    <TableCell><span className="block font-semibold">{p.name}</span><span className="block text-[11.5px] text-muted-foreground">{p.description || '—'}</span></TableCell>
                    <TableCell className="font-semibold">{rupees(p.price)}</TableCell>
                    <TableCell className="text-[13px]">{p.validityLabel || '—'}</TableCell>
                    <TableCell className="text-[13px]">{p.turnaroundDays ?? `${service.turnaroundDays} (default)`}</TableCell>
                    <TableCell>{p.active ? <Badge variant="success">Shown</Badge> : <Badge variant="outline">Hidden</Badge>}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                        <Button size="sm" variant="outline" onClick={() => window.confirm(`Delete the plan "${p.name}"?`) && remove.mutate(p.id)} aria-label={`Delete ${p.name}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit plan' : 'Add a plan'}</DialogTitle>
            <DialogDescription>The customer pays exactly this price. It is read from the database when they pay.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <FormField label="Plan name" htmlFor="p-name"><Input id="p-name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Express" autoFocus /></FormField>
            <FormField label="Price (₹)" htmlFor="p-price"><Input id="p-price" type="number" min={1} step="0.01" inputMode="decimal" value={form.price} onChange={(e) => set('price', e.target.value)} /></FormField>
            <FormField label="Valid for" htmlFor="p-valid" hint="Optional, e.g. 2 Years"><Input id="p-valid" value={form.validityLabel} onChange={(e) => set('validityLabel', e.target.value)} /></FormField>
            <FormField label="Working days" htmlFor="p-days" hint="Empty = use the document default"><Input id="p-days" type="number" min={0} value={form.turnaroundDays} onChange={(e) => set('turnaroundDays', e.target.value)} /></FormField>
            <FormField label="Description" htmlFor="p-desc" className="sm:col-span-2"><Input id="p-desc" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Shown under the plan name" /></FormField>
            <FormField label="Order on screen" htmlFor="p-sort"><Input id="p-sort" type="number" value={form.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} /></FormField>
            <div className="flex items-end justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5">
              <span className="text-[13px] font-bold">Show to customers</span>
              <Switch checked={form.active} onCheckedChange={(v) => set('active', v)} label="Show to customers" />
            </div>
          </div>
          {error && <p role="alert" className={errorBox}>{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="button" onClick={submit} disabled={save.isPending}>{save.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : editing ? 'Save plan' : 'Add plan'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

/* ------------------------------------------------------------------- fields */

const EMPTY_FIELD = { label: '', fieldKey: '', fieldType: 'TEXT', required: true, placeholder: '', helpText: '', options: '', sortOrder: '100', active: true };

function FieldsTab({ service, onChanged }: { service: DocServiceDetail; onChanged: () => void }) {
  const [editing, setEditing] = React.useState<DocField | null>(null);
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState(EMPTY_FIELD);
  const [error, setError] = React.useState('');
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((c) => ({ ...c, [key]: value }));

  const openNew = () => {
    const last = service.fields.reduce((max, f) => Math.max(max, f.sortOrder), 0);
    setEditing(null);
    setForm({ ...EMPTY_FIELD, sortOrder: String(last + 10) });
    setError('');
    setOpen(true);
  };
  const openEdit = (f: DocField) => {
    setEditing(f);
    setForm({
      label: f.label, fieldKey: f.fieldKey, fieldType: f.fieldType, required: f.required, placeholder: f.placeholder || '',
      helpText: f.helpText || '', options: f.options.join('\n'), sortOrder: String(f.sortOrder), active: f.active,
    });
    setError('');
    setOpen(true);
  };

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        fieldKey: form.fieldKey.trim() || null,
        label: form.label.trim(),
        fieldType: form.fieldType,
        required: form.required,
        placeholder: form.placeholder.trim() || null,
        helpText: form.helpText.trim() || null,
        options: form.fieldType === 'SELECT' ? form.options.split('\n').map((o) => o.trim()).filter(Boolean) : [],
        sortOrder: Number(form.sortOrder) || 0,
        active: form.active,
      };
      return editing ? documentsService.updateField(editing.id, payload) : documentsService.createField(service.id, payload);
    },
    onSuccess: () => {
      toast({ title: editing ? 'Field updated' : 'Field added', variant: 'success' });
      setOpen(false);
      onChanged();
    },
    onError: (e) => setError(apiError(e, 'Could not save the field.')),
  });

  const remove = useMutation({
    mutationFn: (id: number) => documentsService.deleteField(id),
    onSuccess: () => { toast({ title: 'Field deleted', description: 'Old orders keep the answers they already have.' }); onChanged(); },
    onError: (e) => toast({ title: 'Could not delete', description: apiError(e, 'Try again.'), variant: 'destructive' }),
  });

  const submit = () => {
    if (!form.label.trim()) return setError('Enter the question the customer will see.');
    if (form.fieldType === 'SELECT' && form.options.split('\n').map((o) => o.trim()).filter(Boolean).length < 2) {
      return setError('A dropdown needs at least two choices, one per line.');
    }
    setError('');
    save.mutate();
  };

  const typeLabel = (t: string) => FIELD_TYPES.find((x) => x.value === t)?.label || t;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">What the customer must fill in</CardTitle>
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4" /> Add field</Button>
      </CardHeader>
      <CardContent className="p-0 sm:p-0">
        {service.fields.length === 0 ? (
          <EmptyState icon={ListChecks} title="No fields yet" description="Name, email and mobile are always asked. Add any extra details this document needs." action={<Button onClick={openNew}><Plus className="h-4 w-4" /> Add field</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead><TableHead>Question</TableHead><TableHead>Type</TableHead><TableHead>Required</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {service.fields.map((f) => (
                  <TableRow key={f.id} className={f.active ? undefined : 'opacity-60'}>
                    <TableCell className="text-[13px]">{f.sortOrder}</TableCell>
                    <TableCell><span className="block font-semibold">{f.label}</span><span className="block text-[11.5px] text-muted-foreground">{f.fieldKey}{f.fieldType === 'SELECT' ? ` · ${f.options.length} choices` : ''}</span></TableCell>
                    <TableCell className="text-[13px]">{typeLabel(f.fieldType)}</TableCell>
                    <TableCell>{f.required ? <Badge variant="soft">Required</Badge> : <Badge variant="outline">Optional</Badge>}</TableCell>
                    <TableCell>{f.active ? <Badge variant="success">Shown</Badge> : <Badge variant="outline">Hidden</Badge>}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => openEdit(f)} aria-label={`Edit ${f.label}`}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                        <Button size="sm" variant="outline" onClick={() => window.confirm(`Delete the field "${f.label}"?`) && remove.mutate(f.id)} aria-label={`Delete ${f.label}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit field' : 'Add a field'}</DialogTitle>
            <DialogDescription>This is one question on the customer's form.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <FormField label="Question" htmlFor="f-label" className="sm:col-span-2"><Input id="f-label" value={form.label} onChange={(e) => set('label', e.target.value)} placeholder="e.g. GST number" autoFocus /></FormField>
            <FormField label="Answer type">
              <Select value={form.fieldType} onValueChange={(v) => set('fieldType', v)}>
                <SelectTrigger aria-label="Answer type"><SelectValue /></SelectTrigger>
                <SelectContent>{FIELD_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select>
            </FormField>
            <FormField label="Order on form" htmlFor="f-sort" hint="Smaller numbers come first."><Input id="f-sort" type="number" value={form.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} /></FormField>
            {form.fieldType === 'SELECT' && (
              <FormField label="Dropdown choices" htmlFor="f-options" hint="One choice per line." className="sm:col-span-2">
                <Textarea id="f-options" rows={4} value={form.options} onChange={(e) => set('options', e.target.value)} placeholder={'Proprietorship\nPartnership\nLLP'} />
              </FormField>
            )}
            <FormField label="Placeholder" htmlFor="f-ph"><Input id="f-ph" value={form.placeholder} onChange={(e) => set('placeholder', e.target.value)} /></FormField>
            <FormField label="Help text" htmlFor="f-help"><Input id="f-help" value={form.helpText} onChange={(e) => set('helpText', e.target.value)} /></FormField>
            {!editing && (
              <FormField label="Key" htmlFor="f-key" hint="Optional. Made from the question if empty. Cannot change later." className="sm:col-span-2"><Input id="f-key" value={form.fieldKey} onChange={(e) => set('fieldKey', e.target.value)} /></FormField>
            )}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5">
              <span className="text-[13px] font-bold">Required</span>
              <Switch checked={form.required} onCheckedChange={(v) => set('required', v)} label="Required" />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5">
              <span className="text-[13px] font-bold">Show on form</span>
              <Switch checked={form.active} onCheckedChange={(v) => set('active', v)} label="Show on form" />
            </div>
          </div>
          {error && <p role="alert" className={errorBox}>{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="button" onClick={submit} disabled={save.isPending}>{save.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : editing ? 'Save field' : 'Add field'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
