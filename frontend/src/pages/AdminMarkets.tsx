'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeIndianRupee, Building2, Check, Globe2, Loader2, Pencil, Percent, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { FormField } from '@/components/layout/AuthLayout';
import { marketsService } from '@/services/markets.service';
import { apiError } from '@/lib/api';
import { formatNumber, timeAgo } from '@/lib/format';
import { toast } from '@/hooks/use-toast';
import type { DestinationMarket, ExchangeRate } from '@/types';

export default function AdminMarkets() {
  const queryClient = useQueryClient();
  const marketsQ = useQuery({ queryKey: ['markets-admin'], queryFn: marketsService.listDestinationsAdmin });
  const ratesQ = useQuery({ queryKey: ['exchange-rates'], queryFn: marketsService.listExchangeRates });
  const markets: DestinationMarket[] = marketsQ.data || [];
  const rates: ExchangeRate[] = ratesQ.data || [];

  const [countryDialog, setCountryDialog] = React.useState<{ open: boolean; market: DestinationMarket | null }>({ open: false, market: null });
  const [cityMarket, setCityMarket] = React.useState<DestinationMarket | null>(null);
  const refreshMarkets = () => {
    queryClient.invalidateQueries({ queryKey: ['markets-admin'] });
    queryClient.invalidateQueries({ queryKey: ['markets'] });
  };

  /* ---- exchange rates ---- */
  const [rateCurrency, setRateCurrency] = React.useState('USD');
  const [rateValue, setRateValue] = React.useState('');
  const [rateSource, setRateSource] = React.useState('');
  const [rateSaving, setRateSaving] = React.useState(false);

  // Currencies worth publishing: every enabled destination plus USD (freight).
  const neededCurrencies = React.useMemo(() => {
    const set = new Set<string>(['USD']);
    markets.filter((m) => m.destinationEnabled && m.currencyCode).forEach((m) => set.add(m.currencyCode as string));
    return [...set];
  }, [markets]);
  const missing = neededCurrencies.filter((c) => !rates.some((r) => r.currency === c));

  const addRate = async (event: React.FormEvent) => {
    event.preventDefault();
    const currency = rateCurrency.trim().toUpperCase();
    const value = Number(rateValue);
    if (!/^[A-Z]{3}$/.test(currency) || currency === 'INR') {
      toast({ title: 'Check the currency', description: 'Enter a foreign currency code such as USD, AED or SAR.', variant: 'destructive' });
      return;
    }
    if (!(value > 0)) {
      toast({ title: 'Enter the rate', description: `How many rupees is 1 ${currency}?`, variant: 'destructive' });
      return;
    }
    setRateSaving(true);
    try {
      await marketsService.addExchangeRate({ currency, inrPerUnit: value, source: rateSource.trim() || undefined });
      toast({ title: `${currency} rate published`, description: `1 ${currency} = ₹${formatNumber(value, 4)}`, variant: 'success' });
      setRateValue('');
      queryClient.invalidateQueries({ queryKey: ['exchange-rates'] });
    } catch (e: any) {
      toast({ title: 'Could not publish the rate', description: apiError(e), variant: 'destructive' });
    } finally {
      setRateSaving(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Markets & Exchange Rates"
        description="Choose which countries exporters can sell into, set each market's VAT and commission, and publish the daily exchange rates the calculator uses."
        actions={<Button onClick={() => setCountryDialog({ open: true, market: null })}><Plus className="h-4 w-4" /> Add country</Button>}
      />

      {/* Exchange rates */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BadgeIndianRupee className="h-5 w-5 text-brand-600 dark:text-brand-400" /> Daily exchange rates
          </CardTitle>
          <CardDescription>
            Enter how many rupees one unit of the currency is worth, e.g. 1 AED = ₹22.90. The calculator fills in its rate from here.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {missing.length > 0 && (
            <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
              No rate published yet for: {missing.join(', ')}. Exporters must type these in by hand until you add them.
            </p>
          )}

          {ratesQ.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : rates.length === 0 ? (
            <EmptyState icon={RefreshCw} title="No exchange rates yet" description="Publish today's rates using the form below." className="py-6" />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {rates.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => { setRateCurrency(r.currency || ''); setRateValue(String(r.inrPerUnit ?? '')); }}
                  className="rounded-2xl border border-border/80 bg-card p-4 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift dark:hover:border-brand-700"
                  title="Click to update this rate"
                >
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">1 {r.currency}</p>
                  <p className="mt-0.5 font-display text-xl font-extrabold">₹{formatNumber(Number(r.inrPerUnit), 4)}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{timeAgo(r.effectiveDate)} · {r.source || 'Admin entry'}</p>
                </button>
              ))}
            </div>
          )}

          <form onSubmit={addRate} className="grid items-end gap-3 sm:grid-cols-[110px_1fr_1fr_auto]" noValidate>
            <FormField label="Currency" htmlFor="rateCurrency">
              <Input id="rateCurrency" value={rateCurrency} onChange={(e) => setRateCurrency(e.target.value.toUpperCase())} maxLength={3} className="font-mono uppercase" placeholder="USD" />
            </FormField>
            <FormField label={`1 ${rateCurrency || 'unit'} = ₹`} htmlFor="rateValue">
              <Input id="rateValue" type="number" inputMode="decimal" min={0} step="any" value={rateValue} onChange={(e) => setRateValue(e.target.value)} placeholder="e.g. 22.90" />
            </FormField>
            <FormField label="Source" htmlFor="rateSource">
              <Input id="rateSource" value={rateSource} onChange={(e) => setRateSource(e.target.value)} placeholder="e.g. Bank TT selling rate" />
            </FormField>
            <Button type="submit" disabled={rateSaving}>
              {rateSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Publish
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Destination markets */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Globe2 className="h-5 w-5 text-brand-600 dark:text-brand-400" /> Destination markets
            <Badge variant="soft">{markets.filter((m) => m.destinationEnabled).length} selling</Badge>
          </CardTitle>
          <CardDescription>
            Edit a country to change its currency, VAT, commission or to switch it on as a selling market. Use City to add the cities you trade in.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 sm:p-0">
          {marketsQ.isLoading ? (
            <div className="space-y-3 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : marketsQ.isError ? (
            <p role="alert" className="m-5 rounded-xl bg-red-50 px-3.5 py-2.5 text-[13px] font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">
              Could not load the countries: {apiError(marketsQ.error)}
            </p>
          ) : markets.length === 0 ? (
            <EmptyState icon={Globe2} title="No countries yet" description="Add the first country you sell into." className="py-8" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Country</TableHead>
                  <TableHead className="w-[100px]">Currency</TableHead>
                  <TableHead className="w-[110px]"><span className="inline-flex items-center gap-1"><Percent className="h-3 w-3" /> VAT / GST</span></TableHead>
                  <TableHead className="w-[120px]"><span className="inline-flex items-center gap-1"><Percent className="h-3 w-3" /> Commission</span></TableHead>
                  <TableHead>Selling market</TableHead>
                  <TableHead className="text-right">Manage</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {markets.map((m) => (
                  <TableRow key={m.countryId}>
                    <TableCell>
                      <p className="font-semibold">{m.name} <span className="font-mono text-[11px] text-muted-foreground">{m.code}</span></p>
                    </TableCell>
                    <TableCell className="font-mono font-semibold">{m.currencyCode || '—'}</TableCell>
                    <TableCell>{m.vatRatePercent != null ? `${formatNumber(Number(m.vatRatePercent), 2)}%` : '—'}</TableCell>
                    <TableCell>{m.defaultCommissionPercent != null ? `${formatNumber(Number(m.defaultCommissionPercent), 2)}%` : '—'}</TableCell>
                    <TableCell>
                      {m.code === 'IND' ? (
                        <Badge variant="outline">Origin</Badge>
                      ) : m.destinationEnabled ? (
                        <Badge variant="success">Selling</Badge>
                      ) : (
                        <Badge variant="outline">Off</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button type="button" size="sm" variant="outline" onClick={() => setCityMarket(m)}><Building2 className="h-3.5 w-3.5" /> City</Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => setCountryDialog({ open: true, market: m })}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CountryDialog
        open={countryDialog.open}
        market={countryDialog.market}
        onOpenChange={(o) => setCountryDialog((c) => ({ ...c, open: o }))}
        onSaved={refreshMarkets}
      />
      <CitiesDialog market={cityMarket} onClose={() => setCityMarket(null)} />

      <p className="px-1 text-[12px] leading-relaxed text-muted-foreground">
        VAT rules and exemptions change and differ by product and HS code — confirm each figure with your customs adviser before you enable a market. Exporters always see these values as editable defaults, not tax advice.
      </p>
    </div>
  );
}

function CountryDialog({ open, market, onOpenChange, onSaved }: {
  open: boolean;
  market: DestinationMarket | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const editing = market !== null;
  const isOrigin = market?.code === 'IND';
  const [f, setF] = React.useState({ name: '', code: '', currencyCode: '', vat: '', commission: '5', enabled: true });
  const [error, setError] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setError('');
    setF(
      market
        ? {
            name: market.name || '',
            code: market.code || '',
            currencyCode: market.currencyCode || '',
            vat: market.vatRatePercent != null ? String(market.vatRatePercent) : '',
            commission: market.defaultCommissionPercent != null ? String(market.defaultCommissionPercent) : '',
            enabled: Boolean(market.destinationEnabled),
          }
        : { name: '', code: '', currencyCode: '', vat: '', commission: '5', enabled: true }
    );
  }, [open, market]);

  const save = async () => {
    const name = f.name.trim();
    const code = f.code.trim().toUpperCase();
    const currency = f.currencyCode.trim().toUpperCase();
    if (!name) return setError('Enter the country name.');
    if (!/^[A-Z]{3}$/.test(code)) return setError('Country code must be 3 letters, e.g. SAU.');
    if (!/^[A-Z]{3}$/.test(currency)) return setError('Currency must be 3 letters, e.g. SAR.');
    const vat = f.vat.trim() === '' ? null : Number(f.vat);
    const commission = f.commission.trim() === '' ? null : Number(f.commission);
    if ([vat, commission].some((v) => v !== null && (Number.isNaN(v) || v < 0 || v > 100))) {
      return setError('VAT and commission must be between 0 and 100.');
    }
    setError('');
    setSaving(true);
    try {
      const body = { name, code, currencyCode: currency, vatRatePercent: vat, defaultCommissionPercent: commission, destinationEnabled: isOrigin ? false : f.enabled };
      if (editing) await marketsService.updateCountry(market!.countryId as number, body);
      else await marketsService.createCountry(body);
      toast({ title: editing ? `${name} updated` : `${name} added`, description: f.enabled && !isOrigin ? 'It is now a selling market.' : undefined, variant: 'success' });
      onSaved();
      onOpenChange(false);
    } catch (e: any) {
      setError(apiError(e, 'Could not save the country.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${market?.name}` : 'Add a country'}</DialogTitle>
          <DialogDescription>Currency, import VAT and the usual agent commission for this market.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label="Country name" htmlFor="c-name" className="sm:col-span-2">
            <Input id="c-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Saudi Arabia" autoFocus />
          </FormField>
          <FormField label="Country code" htmlFor="c-code" hint="3 letters, e.g. SAU">
            <Input id="c-code" value={f.code} maxLength={3} className="font-mono uppercase" onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} />
          </FormField>
          <FormField label="Currency" htmlFor="c-cur" hint="3 letters, e.g. SAR">
            <Input id="c-cur" value={f.currencyCode} maxLength={3} className="font-mono uppercase" onChange={(e) => setF({ ...f, currencyCode: e.target.value.toUpperCase() })} />
          </FormField>
          <FormField label="Import VAT / GST (%)" htmlFor="c-vat">
            <Input id="c-vat" type="number" inputMode="decimal" min={0} max={100} step="any" value={f.vat} onChange={(e) => setF({ ...f, vat: e.target.value })} />
          </FormField>
          <FormField label="Default commission (%)" htmlFor="c-com">
            <Input id="c-com" type="number" inputMode="decimal" min={0} max={100} step="any" value={f.commission} onChange={(e) => setF({ ...f, commission: e.target.value })} />
          </FormField>
          {!isOrigin && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-3 sm:col-span-2">
              <div>
                <p className="text-sm font-semibold">Selling market</p>
                <p className="text-[12px] text-muted-foreground">Show this country in the calculator and live rates.</p>
              </div>
              <Switch checked={f.enabled} onCheckedChange={(v) => setF({ ...f, enabled: v })} label="Selling market" />
            </div>
          )}
        </div>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="button" onClick={save} disabled={saving}>
            {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : editing ? 'Save changes' : 'Add country'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CitiesDialog({ market, onClose }: { market: DestinationMarket | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const countryId = market?.countryId ?? null;
  const citiesQ = useQuery({
    queryKey: ['admin-cities', countryId],
    queryFn: () => marketsService.listCities(countryId as number),
    enabled: countryId !== null,
  });
  const cities: Array<{ id: number; name: string; state?: string | null }> = citiesQ.data || [];
  const [name, setName] = React.useState('');
  const [state, setState] = React.useState('');
  const [editId, setEditId] = React.useState<number | null>(null);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    setName(''); setState(''); setEditId(null); setError('');
  }, [countryId]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-cities', countryId] });
    queryClient.invalidateQueries({ queryKey: ['cities'] });
  };

  const submit = async () => {
    if (!name.trim()) return setError('Enter the city name.');
    setError('');
    setBusy(true);
    try {
      const body = { name: name.trim(), state: state.trim() || null };
      if (editId !== null) await marketsService.updateCity(editId, body);
      else await marketsService.addCity(countryId as number, body);
      setName(''); setState(''); setEditId(null);
      refresh();
    } catch (e: any) {
      setError(apiError(e, 'Could not save the city.'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    setBusy(true);
    setError('');
    try {
      await marketsService.deleteCity(id);
      if (editId === id) { setEditId(null); setName(''); setState(''); }
      refresh();
    } catch (e: any) {
      setError(apiError(e, 'Could not delete the city.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={market !== null} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Cities in {market?.name}</DialogTitle>
          <DialogDescription>Add the cities you trade in. They appear in the rate forms and port setup.</DialogDescription>
        </DialogHeader>

        <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-border p-2">
          {citiesQ.isLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : citiesQ.isError ? (
            <p className="px-2 py-3 text-sm text-red-600">{apiError(citiesQ.error)}</p>
          ) : cities.length === 0 ? (
            <p className="px-2 py-3 text-sm text-muted-foreground">No cities yet. Add the first one below.</p>
          ) : (
            cities.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 hover:bg-accent">
                <span className="min-w-0 truncate text-sm font-semibold">{c.name}{c.state ? <span className="font-normal text-muted-foreground"> · {c.state}</span> : null}</span>
                <span className="flex shrink-0 gap-1">
                  <Button type="button" size="sm" variant="ghost" aria-label={`Edit ${c.name}`} onClick={() => { setEditId(c.id); setName(c.name); setState(c.state || ''); setError(''); }}><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button type="button" size="sm" variant="ghost" aria-label={`Delete ${c.name}`} disabled={busy} onClick={() => remove(c.id)}><Trash2 className="h-3.5 w-3.5 text-red-600" /></Button>
                </span>
              </div>
            ))
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <FormField label={editId !== null ? 'Edit city' : 'City name'} htmlFor="city-name">
            <Input id="city-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Riyadh" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void submit(); } }} />
          </FormField>
          <FormField label="State / region" htmlFor="city-state" hint="Optional">
            <Input id="city-state" value={state} onChange={(e) => setState(e.target.value)} />
          </FormField>
          <Button type="button" onClick={submit} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : editId !== null ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {editId !== null ? 'Save' : 'Add'}
          </Button>
        </div>
        {editId !== null && (
          <button type="button" className="text-left text-[12.5px] font-semibold text-brand-700 underline dark:text-brand-300" onClick={() => { setEditId(null); setName(''); setState(''); }}>Cancel editing</button>
        )}
        {error && <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
