import * as React from 'react';
import { Anchor, CalendarClock, Check, Globe2, Loader2, Ship } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { Country, Vessel } from '@/types';

const shortDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—';

function daysUntil(value?: string): number | null {
  if (!value) return null;
  const ms = new Date(value).getTime() - Date.now();
  return Number.isFinite(ms) ? Math.ceil(ms / 86_400_000) : null;
}

interface MarketVesselCardProps {
  markets: Country[];
  selectedCountry: string;
  onSelectMarket: (country: Country) => void;
  originPorts: any[];
  destinationPorts: any[];
  originPort: string;
  destinationPort: string;
  onOriginPort: (name: string) => void;
  onDestinationPort: (name: string) => void;
  portsReady: boolean;
  vessels: Vessel[];
  vesselsLoading: boolean;
  vesselsError: boolean;
  selectedVesselId: string;
  onSelectVessel: (id: string) => void;
}

/**
 * Step 2 opener: where are you selling, which ports, and which vessel.
 * Markets, ports and the sailing schedule are all managed by the admin.
 */
export function MarketVesselCard(props: MarketVesselCardProps) {
  const { markets, vessels } = props;
  return (
    <Card>
      <CardContent className="space-y-5 p-4 sm:p-5">
        {/* Market */}
        <section aria-labelledby="market-heading">
          <h3 id="market-heading" className="mb-2 flex items-center gap-2 font-display text-[13.5px] font-bold">
            <Globe2 className="h-4 w-4 text-brand-600" /> Selling market
          </h3>
          {markets.length === 0 ? (
            <p className="rounded-xl bg-muted px-3 py-2.5 text-[12px] text-muted-foreground">
              No destination markets are published yet. The admin adds countries from the admin panel.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Destination market">
              {markets.map((market) => {
                const active = market.name === props.selectedCountry;
                return (
                  <button
                    key={market.id ?? market.code}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => props.onSelectMarket(market)}
                    className={cn(
                      'flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-left text-[13px] font-semibold transition-all',
                      active
                        ? 'border-brand-600 bg-brand-50 text-brand-900 ring-2 ring-brand-500/20 dark:bg-brand-950/50 dark:text-brand-100'
                        : 'border-border bg-card hover:border-brand-300'
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5 text-brand-600" />}
                    <span>{market.name}</span>
                    <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-muted-foreground">
                      {market.currencyCode}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Ports */}
        <section aria-labelledby="ports-heading">
          <h3 id="ports-heading" className="mb-2 flex items-center gap-2 font-display text-[13.5px] font-bold">
            <Anchor className="h-4 w-4 text-brand-600" /> Ports
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <PortSelect label="Loading port (India)" value={props.originPort} ports={props.originPorts} onChange={props.onOriginPort} />
            <PortSelect label="Discharge port" value={props.destinationPort} ports={props.destinationPorts} onChange={props.onDestinationPort} />
          </div>
        </section>

        {/* Vessel */}
        <section aria-labelledby="vessel-heading">
          <h3 id="vessel-heading" className="mb-2 flex items-center gap-2 font-display text-[13.5px] font-bold">
            <Ship className="h-4 w-4 text-brand-600" /> Vessel
            <span className="text-[11px] font-semibold text-muted-foreground">schedule updated by admin</span>
          </h3>

          {!props.portsReady ? (
            <p className="rounded-xl bg-muted px-3 py-2.5 text-[12px] text-muted-foreground">
              Choose a loading port and a discharge port to see upcoming sailings.
            </p>
          ) : props.vesselsLoading ? (
            <p className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2.5 text-[12px] text-muted-foreground" role="status">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading sailings…
            </p>
          ) : props.vesselsError ? (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-[12px] font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">
              Could not load the vessel schedule. You can continue without choosing a vessel.
            </p>
          ) : vessels.length === 0 ? (
            <p className="rounded-xl bg-muted px-3 py-2.5 text-[12px] leading-relaxed text-muted-foreground">
              No upcoming sailings are published for this route yet. You can still calculate the landed cost and pick a vessel later.
            </p>
          ) : (
            <div className="grid gap-2" role="radiogroup" aria-label="Vessel">
              {vessels.map((vessel) => {
                const id = String(vessel.id);
                const active = props.selectedVesselId === id;
                const cutoffDays = daysUntil(vessel.cargoCutoff);
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => props.onSelectVessel(active ? '' : id)}
                    className={cn(
                      'rounded-xl border p-3 text-left transition-all',
                      active
                        ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-500/20 dark:bg-brand-950/50'
                        : 'border-border bg-card hover:border-brand-300'
                    )}
                  >
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-display text-[14px] font-bold">{vessel.name}</span>
                      {vessel.voyageNumber && (
                        <span className="font-mono text-[11px] text-muted-foreground">Voy. {vessel.voyageNumber}</span>
                      )}
                      {vessel.status === 'BOARDING' && (
                        <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                          Boarding
                        </span>
                      )}
                      {active && <Check className="ml-auto h-4 w-4 text-brand-600" />}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-muted-foreground">
                      {vessel.shippingLine && <span>{vessel.shippingLine}</span>}
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-3 w-3" />
                        ETD <strong className="text-foreground">{shortDate(vessel.etd)}</strong>
                        {vessel.eta && (
                          <>
                            {' '}→ ETA <strong className="text-foreground">{shortDate(vessel.eta)}</strong>
                          </>
                        )}
                      </span>
                      {vessel.transitDays ? <span>{vessel.transitDays} days transit</span> : null}
                    </span>
                    {vessel.cargoCutoff && (
                      <span
                        className={cn(
                          'mt-1 block text-[11.5px] font-semibold',
                          cutoffDays !== null && cutoffDays <= 2 ? 'text-amber-700 dark:text-amber-400' : 'text-muted-foreground'
                        )}
                      >
                        Cargo cut-off {shortDate(vessel.cargoCutoff)}
                        {cutoffDays !== null && cutoffDays >= 0 ? ` (${cutoffDays === 0 ? 'today' : `in ${cutoffDays} day${cutoffDays === 1 ? '' : 's'}`})` : ' (passed)'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </CardContent>
    </Card>
  );
}

function PortSelect({
  label,
  value,
  ports,
  onChange,
}: {
  label: string;
  value: string;
  ports: any[];
  onChange: (name: string) => void;
}) {
  const known = ports.some((port) => port.name === value);
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{label}</span>
      <Select value={value || undefined} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue placeholder="Select port" />
        </SelectTrigger>
        <SelectContent>
          {!known && value && <SelectItem value={value}>{value}</SelectItem>}
          {ports.map((port) => (
            <SelectItem key={port.id} value={port.name}>
              {port.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}
