'use client';

import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Clock3, Globe2, Loader2, Megaphone, PackageCheck, Save, Settings2, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { FreshnessTag } from '@/components/common/ProductAvatar';
import { FormField } from '@/components/layout/AuthLayout';
import { ratesService } from '@/services/rates.service';
import { productsService } from '@/services/products.service';
import { marketsService } from '@/services/markets.service';
import { apiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { toast } from '@/hooks/use-toast';

const schema = z.object({
  productVarietyId: z.coerce.number<number>().min(1, 'Select a product variety'),
  marketName: z.string().optional(),
  country: z.string().min(1),
  city: z.string().optional(),
  priceAmount: z.coerce.number<number>().positive('Price must be greater than 0'),
  currency: z.string().min(1),
  pricingUnit: z.string().min(1),
  packagingDetails: z.string().optional(),
  originCountry: z.string().optional(),
  effectiveDateTime: z.string().optional(),
  dataSource: z.string().min(1),
  sourceReference: z.string().optional(),
});

type Values = z.infer<typeof schema>;

const DEFAULTS: Values = {
  productVarietyId: 0,
  marketName: '',
  country: '',
  city: '',
  priceAmount: 0,
  currency: '',
  pricingUnit: 'per box',
  packagingDetails: '',
  originCountry: 'India',
  effectiveDateTime: '',
  dataSource: 'ADMIN',
  sourceReference: '',
};

/** The rate form stores "UAE" for the United Arab Emirates; every other country uses its full name. */
const countryLabel = (m: any) => (m?.code === 'ARE' ? 'UAE' : m?.name || '');

/** "UAE" and "United Arab Emirates" are the same market when matching saved rates to a country. */
function rateInCountry(rate: any, market: any): boolean {
  if (!market) return true;
  const a = String(rate.country || '').trim().toLowerCase();
  const names = [market.name, countryLabel(market), market.code].filter(Boolean).map((x: string) => x.toLowerCase());
  return names.includes(a);
}

export default function AdminRates() {
  const queryClient = useQueryClient();
  const varietiesQ = useQuery({ queryKey: ['varieties'], queryFn: productsService.listVarieties });
  const ratesQ = useQuery({ queryKey: ['admin-rates'], queryFn: ratesService.listAll });
  const marketsQ = useQuery({ queryKey: ['markets-admin'], queryFn: marketsService.listDestinationsAdmin });
  const markets: any[] = React.useMemo(
    () => (marketsQ.data || []).filter((m: any) => m.code !== 'IND'),
    [marketsQ.data]
  );
  const varieties: any[] = varietiesQ.data || [];
  const rates: any[] = ratesQ.data || [];

  const [countryId, setCountryId] = React.useState<number | null>(null);
  const [showAll, setShowAll] = React.useState(false);
  const market = markets.find((m: any) => m.countryId === countryId) || null;

  // Start on the first enabled country.
  React.useEffect(() => {
    if (countryId === null && markets.length > 0) setCountryId(markets[0].countryId);
  }, [markets, countryId]);

  const productsQ = useQuery({
    queryKey: ['country-products', countryId],
    queryFn: () => marketsService.listCountryProducts(countryId as number),
    enabled: countryId !== null,
  });
  const countryProducts: any[] = productsQ.data || [];
  const enabledProductIds = React.useMemo(
    () => new Set<number>(countryProducts.filter((p) => p.enabled).map((p) => p.productId)),
    [countryProducts]
  );
  // If the products list cannot be loaded (for example the backend was not restarted after the update),
  // keep the form usable with every product instead of hiding it.
  const productsFailed = productsQ.isError;
  const countryVarieties = productsFailed ? varieties : varieties.filter((v: any) => enabledProductIds.has(v.productId));

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  // Switching country resets the form to that country's currency.
  React.useEffect(() => {
    if (market) {
      reset({ ...DEFAULTS, country: countryLabel(market), currency: market.currencyCode || '' });
    }
  }, [market?.countryId]); // eslint-disable-line react-hooks/exhaustive-deps

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-rates'] });
    queryClient.invalidateQueries({ queryKey: ['rates'] });
  };

  const staleMutation = useMutation({
    mutationFn: (id: number) => ratesService.markStale(id),
    onSuccess: () => {
      toast({ title: 'Rate marked stale', description: 'Customers will no longer see it as a current rate.', variant: 'success' });
      invalidate();
    },
    onError: (e) => toast({ title: 'Action failed', description: apiError(e), variant: 'destructive' }),
  });

  const publishMutation = useMutation({
    mutationFn: (id: number) => ratesService.publishRate(id, { status: 'PUBLISHED' }),
    onSuccess: () => {
      toast({ title: 'Rate published', description: 'Customers can now see this price.', variant: 'success' });
      invalidate();
    },
    onError: (e) => toast({ title: 'Action failed', description: apiError(e), variant: 'destructive' }),
  });

  const onSubmit = async (data: Values) => {
    if (!market) return;
    try {
      const city = data.city?.trim() || '';
      const created = await ratesService.createRate({
        ...data,
        country: countryLabel(market),
        city: city || market.name,
        marketName: data.marketName?.trim() || `${city || market.name} wholesale market`,
        currency: data.currency.trim().toUpperCase(),
        effectiveDateTime: data.effectiveDateTime ? new Date(data.effectiveDateTime).toISOString() : new Date().toISOString(),
      });
      // The API creates a draft first. Publish it explicitly so customers see it immediately.
      await ratesService.publishRate(created.id, { status: 'PUBLISHED' });
      toast({ title: 'Rate published', description: `Customers can now see this ${market.name} price in ${data.currency}.`, variant: 'success' });
      reset({ ...DEFAULTS, country: countryLabel(market), currency: market.currencyCode || '' });
      invalidate();
    } catch (e: any) {
      toast({ title: 'Could not publish rate', description: apiError(e), variant: 'destructive' });
    }
  };

  const visibleRates = showAll ? rates : rates.filter((r) => rateInCountry(r, market));

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Manage Market Rates"
        description="Choose a country, choose the products it trades, then publish rates in that country's own currency. Rates are admin-entered and labelled with source and time."
        actions={
          <Button asChild variant="outline"><Link to="/admin/markets"><Globe2 className="h-4 w-4" /> Countries & currencies</Link></Button>
        }
      />

      {/* Step 1: country */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
          {marketsQ.isLoading ? (
            <Skeleton className="h-12 w-full sm:w-80" />
          ) : markets.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No country has been added yet. Open <Link className="font-semibold text-brand-700 underline dark:text-brand-300" to="/admin/markets">Markets & Exchange Rates</Link> and add the countries you sell to.
            </p>
          ) : (
            <>
              <div className="w-full sm:max-w-sm">
                <FormField label="1. Country">
                  <Select value={countryId !== null ? String(countryId) : undefined} onValueChange={(v) => setCountryId(Number(v))}>
                    <SelectTrigger aria-label="Country"><SelectValue placeholder="Choose a country" /></SelectTrigger>
                    <SelectContent>
                      {markets.map((m: any) => (
                        <SelectItem key={m.countryId} value={String(m.countryId)}>{m.name} · {m.currencyCode}{m.destinationEnabled ? '' : ' (not selling yet)'}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {market && <Badge variant="soft">{market.currencyCode}</Badge>}
                <Badge variant={enabledProductIds.size > 0 ? 'success' : 'warn'}>
                  {productsQ.isLoading ? 'Loading products…' : `${enabledProductIds.size} product${enabledProductIds.size === 1 ? '' : 's'}`}
                </Badge>
                <ManageProducts
                  countryId={countryId}
                  countryName={market?.name || ''}
                  products={countryProducts}
                  loading={productsQ.isLoading}
                  onSaved={() => {
                    queryClient.invalidateQueries({ queryKey: ['country-products', countryId] });
                  }}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid items-start gap-5 xl:grid-cols-[420px_1fr]">
        {/* Step 3: publish a rate */}
        <Card className="xl:sticky xl:top-[92px]">
          <CardHeader className="flex-row items-center gap-3 space-y-0 pb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-300">
              <Megaphone className="h-5 w-5" />
            </span>
            <div>
              <CardTitle className="text-base">Publish a rate{market ? ` for ${market.name}` : ''}</CardTitle>
              <p className="text-[13px] text-muted-foreground">Goes live for subscribers instantly.</p>
            </div>
          </CardHeader>
          <CardContent>
            {!market ? (
              <p className="text-sm text-muted-foreground">Choose a country first.</p>
            ) : productsQ.isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : !productsFailed && enabledProductIds.size === 0 ? (
              <EmptyState
                icon={PackageCheck}
                title={`No products for ${market.name} yet`}
                description="Use Manage products above to choose what this country trades. Then you can publish its rates."
                className="py-6"
              />
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                {productsFailed && (
                  <p role="alert" className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                    Could not load this country's product list ({apiError(productsQ.error)}). Showing all products. Restart the backend so the new update is active.
                  </p>
                )}
                <FormField label={`2. Product traded in ${market.name}`} error={errors.productVarietyId?.message}>
                  <Controller
                    control={control}
                    name="productVarietyId"
                    render={({ field }) => (
                      <Select value={field.value ? String(field.value) : undefined} onValueChange={(v) => field.onChange(Number(v))}>
                        <SelectTrigger>
                          <SelectValue placeholder={varietiesQ.isLoading ? 'Loading varieties…' : 'Select variety'} />
                        </SelectTrigger>
                        <SelectContent>
                          {countryVarieties.map((v: any) => (
                            <SelectItem key={v.id} value={String(v.id)}>
                              {v.productName} — {v.variety} / {v.grade}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {!varietiesQ.isLoading && countryVarieties.length === 0 && (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      The chosen products have no varieties yet. Add them in <Link className="font-semibold underline" to="/admin/products">Products & Varieties</Link>.
                    </p>
                  )}
                </FormField>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="3. Price" error={errors.priceAmount?.message}>
                    <Input type="number" inputMode="decimal" step="any" placeholder="42.50" {...register('priceAmount')} />
                  </FormField>
                  <FormField label="Currency" hint={`${market.name} uses ${market.currencyCode}`}>
                    <Input maxLength={3} className="uppercase" {...register('currency')} />
                  </FormField>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Pricing unit">
                    <Controller
                      control={control}
                      name="pricingUnit"
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="per box">Per box</SelectItem>
                            <SelectItem value="per carton">Per carton</SelectItem>
                            <SelectItem value="per kg">Per kg</SelectItem>
                            <SelectItem value="per tonne">Per tonne</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </FormField>
                  <FormField label="Origin country">
                    <Input {...register('originCountry')} />
                  </FormField>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="City" hint="Optional"><Input placeholder="e.g. Riyadh" {...register('city')} /></FormField>
                  <FormField label="Market name" hint="Optional"><Input placeholder={`${market.name} wholesale market`} {...register('marketName')} /></FormField>
                </div>
                <FormField label="Packaging details">
                  <Input placeholder="e.g. 5 kg export carton" {...register('packagingDetails')} />
                </FormField>
                <FormField label="Effective date & time" hint="Leave empty to publish with current time.">
                  <Input type="datetime-local" {...register('effectiveDateTime')} />
                </FormField>
                <FormField label="Source reference">
                  <Input placeholder="e.g. Morning auction, ref-001" {...register('sourceReference')} />
                </FormField>

                <input type="hidden" {...register('dataSource')} />
                <input type="hidden" {...register('country')} />
                <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? <><Loader2 className="h-5 w-5 animate-spin" /> Publishing…</> : <><Save className="h-5 w-5" /> Publish rate</>}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Rates for the country (or all countries) */}
        <Card className="overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5 text-brand-600 dark:text-brand-400" /> Rate ledger{!showAll && market ? ` · ${market.name}` : ''}
              <Badge variant="soft">{visibleRates.length}</Badge>
            </CardTitle>
            <Button type="button" size="sm" variant="outline" onClick={() => setShowAll((v) => !v)}>
              {showAll ? `Only ${market?.name || 'this country'}` : 'Show all countries'}
            </Button>
          </CardHeader>
          <CardContent className="p-0 sm:p-0">
            {ratesQ.isLoading ? (
              <div className="space-y-3 p-5">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
              </div>
            ) : visibleRates.length === 0 ? (
              <EmptyState
                icon={TrendingUp}
                title="No rates yet"
                description={showAll ? 'Publish your first market rate using the form.' : `No rates for ${market?.name || 'this country'} yet. Publish the first one using the form.`}
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Market</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Freshness</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleRates.map((r: any) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <span className="block font-bold leading-tight">{r.productName}</span>
                          <span className="block text-xs text-muted-foreground">{[r.variety, r.grade].filter(Boolean).join(' · ')}</span>
                        </TableCell>
                        <TableCell className="text-[13px] text-muted-foreground">{[r.city, r.country].filter(Boolean).join(', ') || '—'}</TableCell>
                        <TableCell className="whitespace-nowrap text-right font-mono font-semibold">{formatMoney(Number(r.priceAmount), r.currency || 'AED')}</TableCell>
                        <TableCell className="whitespace-nowrap">{r.pricingUnit}</TableCell>
                        <TableCell><Badge variant={r.status === 'PUBLISHED' ? 'success' : 'warn'}>{r.status || 'Published'}</Badge></TableCell>
                        <TableCell><FreshnessTag value={r.lastUpdated} /></TableCell>
                        <TableCell className="text-right">
                          {r.status === 'PUBLISHED' ? (
                            <Button size="sm" variant="outline" disabled={staleMutation.isPending || publishMutation.isPending} onClick={() => staleMutation.mutate(r.id)}>
                              <Clock3 className="h-3.5 w-3.5" /> Mark stale
                            </Button>
                          ) : (
                            <Button size="sm" variant="outline" disabled={staleMutation.isPending || publishMutation.isPending} onClick={() => publishMutation.mutate(r.id)}>
                              <Megaphone className="h-3.5 w-3.5" /> Publish
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- products */

function ManageProducts({
  countryId,
  countryName,
  products,
  loading,
  onSaved,
}: {
  countryId: number | null;
  countryName: string;
  products: any[];
  loading: boolean;
  onSaved: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<Set<number>>(new Set());
  const [search, setSearch] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const openDialog = () => {
    setSelected(new Set(products.filter((p) => p.enabled).map((p) => p.productId)));
    setSearch('');
    setOpen(true);
  };

  const toggle = (id: number) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const shown = products.filter((p) => !search.trim() || p.name.toLowerCase().includes(search.trim().toLowerCase()));

  const save = async () => {
    if (countryId === null) return;
    setSaving(true);
    try {
      await marketsService.setCountryProducts(countryId, Array.from(selected));
      toast({ title: 'Products saved', description: `${countryName} now trades ${selected.size} product${selected.size === 1 ? '' : 's'}.`, variant: 'success' });
      onSaved();
      setOpen(false);
    } catch (e) {
      toast({ title: 'Could not save', description: apiError(e), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={openDialog} disabled={countryId === null || loading}>
        <Settings2 className="h-4 w-4" /> Manage products
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Products traded in {countryName}</DialogTitle>
            <DialogDescription>Tick the products this country buys. You can publish rates only for ticked products.</DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2">
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" aria-label="Search products" />
            <Button type="button" size="sm" variant="outline" onClick={() => setSelected(new Set(products.map((p) => p.productId)))}>All</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setSelected(new Set())}>None</Button>
          </div>
          <div className="max-h-[320px] space-y-1 overflow-y-auto rounded-xl border border-border p-2">
            {shown.length === 0 ? (
              <p className="p-3 text-sm text-muted-foreground">
                {products.length === 0 ? 'No products yet. Add them in Products & Varieties first.' : 'No product matches.'}
              </p>
            ) : (
              shown.map((p) => (
                <label key={p.productId} className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg px-3 py-2 hover:bg-muted">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#206644]"
                    checked={selected.has(p.productId)}
                    onChange={() => toggle(p.productId)}
                  />
                  <span className="flex-1 text-[14px] font-semibold">{p.name}</span>
                  {p.category && <span className="text-xs text-muted-foreground">{p.category}</span>}
                </label>
              ))
            )}
          </div>
          <p className="text-xs text-muted-foreground">{selected.size} selected</p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="button" onClick={save} disabled={saving}>
              {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : 'Save products'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
