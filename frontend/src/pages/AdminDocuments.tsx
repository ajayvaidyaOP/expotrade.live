'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Loader2, Plus, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { FormField } from '@/components/layout/AuthLayout';
import { DOCUMENT_PRESETS, DocIcon, rupees } from '@/components/documents/doc-ui';
import { documentsService } from '@/services/documents.service';
import { apiError } from '@/lib/api';
import { toast } from '@/hooks/use-toast';

/** Admin: every document we offer. Open one to edit its plans (prices) and form fields. */
export default function AdminDocuments() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const listQ = useQuery({ queryKey: ['doc-services-admin'], queryFn: documentsService.adminList });
  const services = listQ.data || [];

  const emptyForm = {
    name: '', code: '', category: '', description: '', instructions: '', turnaroundDays: '4',
    planName: 'Standard', price: '', validity: '',
  };
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState(emptyForm);
  const [picked, setPicked] = React.useState<string[]>([]);
  const [extra, setExtra] = React.useState<Array<{ label: string; type: 'FILE' | 'TEXT' }>>([]);
  const [extraLabel, setExtraLabel] = React.useState('');
  const [extraType, setExtraType] = React.useState<'FILE' | 'TEXT'>('FILE');
  const [error, setError] = React.useState('');

  const keyOf = (label: string, used: Set<string>) => {
    const base = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 50) || 'field';
    let k = base, i = 2;
    while (used.has(k)) k = `${base}_${i++}`;
    used.add(k);
    return k;
  };

  /** Creates the document, its first plan (price) and the details/files it asks for, in one go. */
  const create = useMutation({
    mutationFn: async () => {
      const created = await documentsService.createService({
        code: form.code.trim() || form.name.trim(),
        name: form.name.trim(),
        description: form.description.trim() || null,
        category: form.category.trim() || null,
        iconKey: 'file',
        instructions: form.instructions.trim() || null,
        turnaroundDays: Number(form.turnaroundDays) || 4,
        // Hidden until the admin checks it and switches it on.
        active: false,
        sortOrder: (services.length + 1) * 10,
      });
      try {
        await documentsService.createPlan(created.id, {
          name: form.planName.trim() || 'Standard',
          description: null,
          price: Number(form.price),
          validityLabel: form.validity.trim() || null,
          turnaroundDays: null,
          active: true,
          sortOrder: 10,
        });
        const used = new Set<string>();
        const wanted = [
          ...DOCUMENT_PRESETS.filter((p) => picked.includes(p.key)).map((p) => ({ label: p.label, type: p.type as string })),
          ...extra.map((e) => ({ label: e.label, type: e.type as string })),
        ];
        for (let i = 0; i < wanted.length; i++) {
          await documentsService.createField(created.id, {
            fieldKey: keyOf(wanted[i].label, used),
            label: wanted[i].label,
            fieldType: wanted[i].type,
            required: true,
            placeholder: null,
            helpText: wanted[i].type === 'FILE' ? 'PDF, JPG or PNG, up to 5 MB' : null,
            options: [],
            sortOrder: (i + 1) * 10,
            active: true,
          });
        }
      } catch (e) {
        // The document exists; the editor lets the admin finish the rest.
        toast({ title: 'Document created, but part of the setup failed', description: apiError(e, 'Please check the plan and fields on the next screen.'), variant: 'destructive' });
      }
      return created;
    },
    onSuccess: (created) => {
      toast({ title: 'Document created', description: 'Check the plan and fields, then switch it on so customers can see it.', variant: 'success' });
      queryClient.invalidateQueries({ queryKey: ['doc-services-admin'] });
      setOpen(false);
      navigate(`/admin/documents/${created.id}`);
    },
    onError: (e) => setError(apiError(e, 'Could not create the document.')),
  });

  const submit = () => {
    if (!form.name.trim()) return setError('Enter the document name.');
    const price = Number(form.price);
    if (!form.price.trim() || !(price > 0)) return setError('Enter the price in rupees (more than 0).');
    setError('');
    create.mutate();
  };

  const addExtra = () => {
    const label = extraLabel.trim();
    if (!label) return;
    setExtra((c) => [...c, { label, type: extraType }]);
    setExtraLabel('');
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Document Services"
        description="Choose which documents customers can order, set the plans and prices, and decide what details each form asks for."
        actions={
          <>
            <Button asChild variant="outline"><Link to="/admin/document-orders">Orders queue</Link></Button>
            <Button type="button" onClick={() => { setForm(emptyForm); setPicked([]); setExtra([]); setExtraLabel(''); setError(''); setOpen(true); }}>
              <Plus className="h-4 w-4" /> Add document
            </Button>
          </>
        }
      />

      <Card className="overflow-hidden">
        <CardContent className="p-0 sm:p-0">
          {listQ.isLoading ? (
            <div className="space-y-3 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>
          ) : listQ.isError ? (
            <EmptyState icon={FileText} title="Could not load the documents" action={<Button onClick={() => listQ.refetch()}>Retry</Button>} />
          ) : services.length === 0 ? (
            <EmptyState icon={FileText} title="No documents yet" action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add document</Button>} />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Active plans</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>Days</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Manage</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {services.map((s) => (
                    <TableRow key={s.id} className={s.active ? undefined : 'opacity-60'}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                            <DocIcon iconKey={s.iconKey} className="h-5 w-5" />
                          </span>
                          <span>
                            <span className="block font-semibold">{s.name}</span>
                            <span className="block text-[11.5px] text-muted-foreground">{s.code}</span>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-[13px]">{s.category || '—'}</TableCell>
                      <TableCell className="text-[13px]">{s.planCount}</TableCell>
                      <TableCell className="text-[13px] font-semibold">{rupees(s.startingPrice)}</TableCell>
                      <TableCell className="text-[13px]">{s.turnaroundDays}</TableCell>
                      <TableCell>
                        {s.active && s.planCount > 0 ? <Badge variant="success">Visible</Badge>
                          : s.active ? <Badge variant="warn">No active plan</Badge>
                          : <Badge variant="outline">Hidden</Badge>}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/admin/documents/${s.id}`}><Settings2 className="h-3.5 w-3.5" /> Edit</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add a document</DialogTitle>
            <DialogDescription>Set the price and choose what the customer must give you. You can change everything later.</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <section className="grid gap-3.5 sm:grid-cols-2">
              <FormField label="Document name" htmlFor="d-name" className="sm:col-span-2">
                <Input id="d-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. GST Registration" autoFocus />
              </FormField>
              <FormField label="Category" htmlFor="d-cat" hint="Optional, e.g. Registration, Licence">
                <Input id="d-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              </FormField>
              <FormField label="Working days to deliver" htmlFor="d-days">
                <Input id="d-days" type="number" min={0} value={form.turnaroundDays} onChange={(e) => setForm({ ...form, turnaroundDays: e.target.value })} />
              </FormField>
              <FormField label="Short description" htmlFor="d-desc" className="sm:col-span-2">
                <Input id="d-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Shown to the customer on the document card" />
              </FormField>
              <FormField label="Instructions for the customer" htmlFor="d-ins" className="sm:col-span-2" hint="Optional. Shown at the top of the form.">
                <Input id="d-ins" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
              </FormField>
            </section>

            <section className="space-y-3 rounded-2xl border border-border p-4">
              <h3 className="text-sm font-bold">Price</h3>
              <div className="grid gap-3.5 sm:grid-cols-3">
                <FormField label="Plan name" htmlFor="d-plan">
                  <Input id="d-plan" value={form.planName} onChange={(e) => setForm({ ...form, planName: e.target.value })} />
                </FormField>
                <FormField label="Price (₹)" htmlFor="d-price">
                  <Input id="d-price" type="number" min={1} inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="e.g. 1500" />
                </FormField>
                <FormField label="Validity" htmlFor="d-val" hint="Optional, e.g. 1 year">
                  <Input id="d-val" value={form.validity} onChange={(e) => setForm({ ...form, validity: e.target.value })} />
                </FormField>
              </div>
              <p className="text-[12px] text-muted-foreground">Need more plans (for example 1 year and 3 years)? Add them on the next screen.</p>
            </section>

            <section className="space-y-3 rounded-2xl border border-border p-4">
              <h3 className="text-sm font-bold">What must the customer give you?</h3>
              <p className="text-[12px] text-muted-foreground">Tick the documents to upload and the details to fill in. All of them will be required.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {DOCUMENT_PRESETS.map((p) => (
                  <label key={p.key} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border px-3 py-2 text-[13px] font-semibold has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 dark:has-[:checked]:bg-brand-950/50">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[hsl(var(--primary))]"
                      checked={picked.includes(p.key)}
                      onChange={(e) => setPicked((c) => (e.target.checked ? [...c, p.key] : c.filter((k) => k !== p.key)))}
                    />
                    <span className="flex-1">{p.label}</span>
                    <span className="text-[10.5px] font-bold uppercase text-muted-foreground">{p.type === 'FILE' ? 'Upload' : 'Detail'}</span>
                  </label>
                ))}
              </div>
              {extra.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {extra.map((e, i) => (
                    <li key={i}>
                      <Badge variant="soft" className="gap-1.5">
                        {e.label} · {e.type === 'FILE' ? 'Upload' : 'Detail'}
                        <button type="button" aria-label={`Remove ${e.label}`} onClick={() => setExtra((c) => c.filter((_, j) => j !== i))}>×</button>
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[180px] flex-1">
                  <Input value={extraLabel} onChange={(e) => setExtraLabel(e.target.value)} placeholder="Something else, e.g. Shop licence" aria-label="Another item" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addExtra(); } }} />
                </div>
                <select
                  value={extraType}
                  onChange={(e) => setExtraType(e.target.value as 'FILE' | 'TEXT')}
                  aria-label="Type"
                  className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="FILE">Upload</option>
                  <option value="TEXT">Detail</option>
                </select>
                <Button type="button" variant="outline" onClick={addExtra}><Plus className="h-4 w-4" /> Add</Button>
              </div>
            </section>

            {error && <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="button" onClick={submit} disabled={create.isPending}>
              {create.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating…</> : 'Create document'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
