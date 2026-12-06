'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Loader2, Pencil, Plus, Ship } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { FormField } from '@/components/layout/AuthLayout';
import { vesselsService } from '@/services/vessels.service';
import { portsService } from '@/services/ports.service';
import { apiError } from '@/lib/api';
import { toast } from '@/hooks/use-toast';

/** Shape returned by the backend (VesselResponse). Kept loose so it works with your existing types. */
interface VesselRow {
  id: number;
  vesselName: string;
  voyageNumber?: string | null;
  shippingLine?: string | null;
  originPortId?: number | null;
  originPortName?: string | null;
  destinationPortId?: number | null;
  destinationPortName?: string | null;
  containerType?: string | null;
  cutoffAt?: string | null;
  etd?: string | null;
  eta?: string | null;
  transitDays?: number | null;
  freightAmount?: number | string | null;
  freightCurrency?: string | null;
  scheduleStatus?: string | null;
  notes?: string | null;
  active?: boolean;
}

/** Status is calculated by the backend from the dates, so it is display-only. */
const SCHEDULE: Record<string, { label: string; badge: 'soft' | 'warn' | 'outline' }> = {
  UPCOMING: { label: 'Upcoming', badge: 'soft' },
  CUTOFF_PASSED: { label: 'Cut-off passed', badge: 'warn' },
  DEPARTED: { label: 'Departed', badge: 'outline' },
};

/** ISO instant → value for <input type="datetime-local"> in the admin's local time. */
function toLocalInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const fromLocalInput = (value: string): string | null => (value ? new Date(value).toISOString() : null);

const fmt = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    : '—';

interface FormValues {
  name: string;
  shippingLine: string;
  voyageNumber: string;
  originPortId: string;
  destinationPortId: string;
  cutoffAt: string;
  etd: string;
  eta: string;
  transitDays: string;
  containerType: string;
  freightAmount: string;
  freightCurrency: string;
  notes: string;
  active: boolean;
}

const EMPTY: FormValues = {
  name: '',
  shippingLine: '',
  voyageNumber: '',
  originPortId: '',
  destinationPortId: '',
  cutoffAt: '',
  etd: '',
  eta: '',
  transitDays: '',
  containerType: 'REEFER',
  freightAmount: '',
  freightCurrency: 'USD',
  notes: '',
  active: true,
};

export default function AdminVessels() {
  const queryClient = useQueryClient();
  const vesselsQ = useQuery({ queryKey: ['vessels-admin'], queryFn: vesselsService.listAdmin });
  const portsQ = useQuery({ queryKey: ['ports'], queryFn: portsService.listPorts });
  const vessels = (vesselsQ.data || []) as unknown as VesselRow[];
  const ports: any[] = portsQ.data || [];

  const [editing, setEditing] = React.useState<VesselRow | null>(null);
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState<FormValues>(EMPTY);
  const [error, setError] = React.useState('');
  const [filter, setFilter] = React.useState<'upcoming' | 'all'>('upcoming');

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => setForm((c) => ({ ...c, [key]: value }));

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setError('');
    setOpen(true);
  };

  const openEdit = (vessel: VesselRow) => {
    setEditing(vessel);
    setForm({
      name: vessel.vesselName || '',
      shippingLine: vessel.shippingLine || '',
      voyageNumber: vessel.voyageNumber || '',
      originPortId: String(vessel.originPortId ?? ''),
      destinationPortId: String(vessel.destinationPortId ?? ''),
      cutoffAt: toLocalInput(vessel.cutoffAt),
      etd: toLocalInput(vessel.etd),
      eta: toLocalInput(vessel.eta),
      transitDays: vessel.transitDays ? String(vessel.transitDays) : '',
      containerType: vessel.containerType || '',
      freightAmount: vessel.freightAmount != null ? String(vessel.freightAmount) : '',
      freightCurrency: vessel.freightCurrency || 'USD',
      notes: vessel.notes || '',
      active: vessel.active !== false,
    });
    setError('');
    setOpen(true);
  };

  const validate = (): string | null => {
    if (!form.name.trim()) return 'Enter the vessel name.';
    if (!form.originPortId || !form.destinationPortId) return 'Choose both the loading and the discharge port.';
    if (form.originPortId === form.destinationPortId) return 'Loading and discharge ports must be different.';
    if (!form.etd) return 'Enter the ETD (estimated departure).';
    if (form.eta && new Date(form.eta) <= new Date(form.etd)) return 'ETA must be after the ETD.';
    if (form.cutoffAt && new Date(form.cutoffAt) > new Date(form.etd)) return 'Cargo cut-off must be on or before the ETD.';
    if (form.freightAmount) {
      if (Number(form.freightAmount) < 0 || Number.isNaN(Number(form.freightAmount))) return 'Freight amount must be zero or more.';
      if (!/^[A-Z]{3}$/.test(form.freightCurrency.trim().toUpperCase())) return 'Enter the freight currency as a 3-letter code, e.g. USD.';
    }
    return null;
  };

  const save = useMutation({
    mutationFn: () => {
      const hasFreight = form.freightAmount.trim() !== '';
      // Field names match the backend VesselRequest exactly.
      const payload = {
        vesselName: form.name.trim(),
        shippingLine: form.shippingLine.trim() || null,
        voyageNumber: form.voyageNumber.trim() || null,
        originPortId: Number(form.originPortId),
        destinationPortId: Number(form.destinationPortId),
        containerType: form.containerType.split(',')[0].trim().toUpperCase() || null,
        cutoffAt: fromLocalInput(form.cutoffAt),
        etd: fromLocalInput(form.etd),
        eta: fromLocalInput(form.eta),
        transitDays: form.transitDays ? Number(form.transitDays) : null,
        freightAmount: hasFreight ? Number(form.freightAmount) : null,
        freightCurrency: hasFreight ? form.freightCurrency.trim().toUpperCase() : null,
        notes: form.notes.trim() || null,
        active: form.active,
      };
      return editing?.id
        ? vesselsService.update(editing.id, payload as any)
        : vesselsService.create(payload as any);
    },
    onSuccess: () => {
      toast({ title: editing ? 'Vessel updated' : 'Vessel added', description: 'The calculator shows the new schedule immediately.', variant: 'success' });
      queryClient.invalidateQueries({ queryKey: ['vessels-admin'] });
      queryClient.invalidateQueries({ queryKey: ['vessels'] });
      setOpen(false);
    },
    onError: (e) => setError(apiError(e, 'Could not save the vessel.')),
  });

  const submit = () => {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    save.mutate();
  };

  const now = Date.now();
  const visible = vessels.filter((v) => filter === 'all' || (v.etd && new Date(v.etd).getTime() >= now - 86_400_000));

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Vessel Schedule"
        description="Publish sailings with ETD, ETA and cargo cut-off. Exporters pick a vessel in the calculator and the dates are saved on their cost sheet."
        actions={
          <Button type="button" onClick={openNew}>
            <Plus className="h-4 w-4" /> Add vessel
          </Button>
        }
      />

      <div className="inline-flex rounded-lg bg-muted p-0.5" role="group" aria-label="Schedule filter">
        {(['upcoming', 'all'] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className={`min-h-[34px] rounded-[7px] px-3.5 text-[12.5px] font-bold transition-all ${filter === key ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {key === 'upcoming' ? 'Upcoming' : 'All sailings'}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0 sm:p-0">
          {vesselsQ.isLoading ? (
            <div className="space-y-3 p-5">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 rounded-xl" />)}
            </div>
          ) : vesselsQ.isError ? (
            <EmptyState icon={Ship} title="Could not load the schedule" description="Please retry in a moment." action={<Button onClick={() => vesselsQ.refetch()}>Retry</Button>} />
          ) : visible.length === 0 ? (
            <EmptyState icon={Ship} title="No sailings yet" description="Add the next vessels on each route so exporters can plan their shipments." action={<Button onClick={openNew}><Plus className="h-4 w-4" /> Add vessel</Button>} />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vessel</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead>Cut-off</TableHead>
                    <TableHead>ETD</TableHead>
                    <TableHead>ETA</TableHead>
                    <TableHead>Freight</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Edit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((vessel) => {
                    const status = SCHEDULE[vessel.scheduleStatus || ''] || SCHEDULE.UPCOMING;
                    return (
                      <TableRow key={vessel.id} className={vessel.active === false ? 'opacity-55' : undefined}>
                        <TableCell>
                          <p className="font-semibold">{vessel.vesselName}</p>
                          <p className="text-[11.5px] text-muted-foreground">
                            {[vessel.shippingLine, vessel.voyageNumber && `Voy. ${vessel.voyageNumber}`, vessel.containerType].filter(Boolean).join(' · ') || '—'}
                          </p>
                        </TableCell>
                        <TableCell className="text-[13px]">
                          {vessel.originPortName} → {vessel.destinationPortName}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-[13px]">{fmt(vessel.cutoffAt)}</TableCell>
                        <TableCell className="whitespace-nowrap text-[13px] font-semibold">{fmt(vessel.etd)}</TableCell>
                        <TableCell className="whitespace-nowrap text-[13px]">
                          {fmt(vessel.eta)}
                          {vessel.transitDays ? <span className="block text-[11px] text-muted-foreground">{vessel.transitDays} days</span> : null}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-[13px]">
                          {vessel.freightAmount != null && vessel.freightAmount !== ''
                            ? `${vessel.freightCurrency || ''} ${Number(vessel.freightAmount).toLocaleString('en-IN')}`
                            : '—'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={status.badge}>{status.label}</Badge>
                          {vessel.active === false && <Badge variant="outline" className="ml-1.5">Hidden</Badge>}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button type="button" size="sm" variant="outline" onClick={() => openEdit(vessel)} aria-label={`Edit ${vessel.vesselName}`}>
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-brand-600" /> {editing ? 'Edit vessel' : 'Add a vessel'}
            </DialogTitle>
            <DialogDescription>Customers see only active sailings that have not yet departed, on the route they select.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <FormField label="Vessel name" htmlFor="v-name">
              <Input id="v-name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. MSC Aurora" autoFocus />
            </FormField>
            <FormField label="Shipping line" htmlFor="v-line">
              <Input id="v-line" value={form.shippingLine} onChange={(e) => set('shippingLine', e.target.value)} placeholder="e.g. MSC" />
            </FormField>
            <FormField label="Voyage number" htmlFor="v-voyage">
              <Input id="v-voyage" value={form.voyageNumber} onChange={(e) => set('voyageNumber', e.target.value)} placeholder="e.g. IM512A" />
            </FormField>
            <FormField label="Container type" htmlFor="v-containers" hint="One type, e.g. REEFER or 40HC">
              <Input id="v-containers" value={form.containerType} onChange={(e) => set('containerType', e.target.value)} />
            </FormField>

            <FormField label="Loading port">
              <PortPicker value={form.originPortId} ports={ports} onChange={(v) => set('originPortId', v)} label="Loading port" />
            </FormField>
            <FormField label="Discharge port">
              <PortPicker value={form.destinationPortId} ports={ports} onChange={(v) => set('destinationPortId', v)} label="Discharge port" />
            </FormField>

            <FormField label="Cargo cut-off" htmlFor="v-cutoff">
              <Input id="v-cutoff" type="datetime-local" value={form.cutoffAt} onChange={(e) => set('cutoffAt', e.target.value)} />
            </FormField>
            <FormField label="ETD (departure)" htmlFor="v-etd">
              <Input id="v-etd" type="datetime-local" value={form.etd} onChange={(e) => set('etd', e.target.value)} />
            </FormField>
            <FormField label="ETA (arrival)" htmlFor="v-eta">
              <Input id="v-eta" type="datetime-local" value={form.eta} onChange={(e) => set('eta', e.target.value)} />
            </FormField>
            <FormField label="Transit days" htmlFor="v-days">
              <Input id="v-days" type="number" min={0} inputMode="numeric" value={form.transitDays} onChange={(e) => set('transitDays', e.target.value)} />
            </FormField>

            <FormField label="Freight per container" htmlFor="v-freight" hint="Optional. Fills ocean freight in the calculator.">
              <Input id="v-freight" type="number" min={0} step="0.01" inputMode="decimal" value={form.freightAmount} onChange={(e) => set('freightAmount', e.target.value)} />
            </FormField>
            <FormField label="Freight currency" htmlFor="v-fcur" hint="3-letter code, e.g. USD">
              <Input id="v-fcur" maxLength={3} value={form.freightCurrency} onChange={(e) => set('freightCurrency', e.target.value.toUpperCase())} />
            </FormField>

            <div className="flex items-end justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5 sm:col-span-2">
              <span>
                <span className="block text-[13px] font-bold">Visible to customers</span>
                <span className="block text-[11.5px] text-muted-foreground">Turn off to hide without deleting.</span>
              </span>
              <Switch checked={form.active} onCheckedChange={(v) => set('active', v)} label="Visible to customers" />
            </div>

            <FormField label="Notes" htmlFor="v-notes" className="sm:col-span-2">
              <Textarea id="v-notes" rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Reefer plugs, transshipment, booking terms…" />
            </FormField>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="button" onClick={submit} disabled={save.isPending}>
              {save.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : editing ? 'Save changes' : 'Add vessel'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PortPicker({ value, ports, onChange, label }: { value: string; ports: any[]; onChange: (v: string) => void; label: string }) {
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger aria-label={label}><SelectValue placeholder="Select port" /></SelectTrigger>
      <SelectContent>
        {ports.map((port) => (
          <SelectItem key={port.id} value={String(port.id)}>{port.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
