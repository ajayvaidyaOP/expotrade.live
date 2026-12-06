import * as React from 'react';
import { BadgeCheck, Landmark, Percent, UserRound } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatNumber } from '@/lib/format';
import type { CostLine, PercentBase } from '@/lib/export-calc';
import { cn } from '@/lib/utils';

export type ChaMode = 'admin' | 'own';

interface ChaProps {
  label: string;
  /** "₹" or the destination currency code. */
  unit: string;
  line?: CostLine;
  /** Admin-published CHA charge for this port (null when none exists). */
  adminCharge: any | null;
  mode: ChaMode;
  onMode: (mode: ChaMode) => void;
  onAmount: (value: number) => void;
}

interface TaxProps {
  label: string;
  hint: string;
  line?: CostLine;
  /** Admin default for the selected market, shown as a reference. */
  defaultPercent?: number | null;
  onToggle: (enabled: boolean) => void;
  onPercent: (value: number) => void;
  /** Optional base selector (commission). */
  onBase?: (base: PercentBase) => void;
}

interface ChargesEssentialsProps {
  marketName: string;
  destCurrency: string;
  originCha: ChaProps;
  destinationCha: ChaProps;
  vat: TaxProps;
  commission: TaxProps;
}

/**
 * The four numbers exporters actually type in: CHA at origin (admin rate or their own),
 * CHA in the destination country, VAT and commission. Everything else lives in the
 * detailed cost list below.
 */
export function ChargesEssentials({ marketName, originCha, destinationCha, vat, commission }: ChargesEssentialsProps) {
  return (
    <Card className="mb-4 border-brand-200/80 dark:border-brand-800">
      <CardContent className="space-y-5 p-4 sm:p-5">
        <div className="grid gap-5 md:grid-cols-2">
          <ChaField {...originCha} icon={<Landmark className="h-4 w-4 text-brand-600" />} />
          <ChaField {...destinationCha} icon={<Landmark className="h-4 w-4 text-brand-600" />} />
        </div>
        <div className="grid gap-5 border-t border-border/70 pt-5 md:grid-cols-2">
          <TaxField {...vat} />
          <TaxField {...commission} />
        </div>
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          VAT is calculated on the CIF value (goods + origin charges + freight + insurance) and is often recoverable by the importer in {marketName}.
          Switch it on only if you bear it. Commission is charged on the sale value.
        </p>
      </CardContent>
    </Card>
  );
}

function ChaField({ label, unit, line, adminCharge, mode, onMode, onAmount, icon }: ChaProps & { icon: React.ReactNode }) {
  const adminAvailable = Boolean(adminCharge);
  const usingAdmin = mode === 'admin' && adminAvailable;
  const value = line?.amount ?? 0;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-[13.5px] font-bold">
          {icon} {label}
        </h3>
      </div>

      <div className="mb-2 inline-flex rounded-lg bg-muted p-0.5" role="group" aria-label={`${label} source`}>
        <button
          type="button"
          disabled={!adminAvailable}
          onClick={() => onMode('admin')}
          aria-pressed={usingAdmin}
          className={cn(
            'inline-flex min-h-[32px] items-center gap-1.5 rounded-[7px] px-3 text-[12px] font-bold transition-all disabled:cursor-not-allowed disabled:opacity-45',
            usingAdmin ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <BadgeCheck className="h-3.5 w-3.5" /> Admin rate
        </button>
        <button
          type="button"
          onClick={() => onMode('own')}
          aria-pressed={!usingAdmin}
          className={cn(
            'inline-flex min-h-[32px] items-center gap-1.5 rounded-[7px] px-3 text-[12px] font-bold transition-all',
            !usingAdmin ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <UserRound className="h-3.5 w-3.5" /> My own rate
        </button>
      </div>

      <div
        className={cn(
          'flex h-11 items-center rounded-xl border border-input bg-card shadow-sm transition-all focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15',
          usingAdmin && 'bg-muted/50'
        )}
      >
        <span className="pl-3.5 font-display text-[13px] font-bold text-muted-foreground">{unit}</span>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          aria-label={`${label} amount`}
          readOnly={usingAdmin}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => onAmount(Number(e.target.value))}
          className="h-full w-full min-w-0 flex-1 border-0 bg-transparent px-2 text-[15px] font-semibold outline-none read-only:cursor-default"
        />
        <span className="pr-3 text-[11px] font-bold text-muted-foreground">per shipment</span>
      </div>

      <p className="mt-1.5 text-[11.5px] leading-snug text-muted-foreground">
        {usingAdmin
          ? `Published by admin${adminCharge?.source ? ` · ${adminCharge.source}` : ''}. Switch to “My own rate” to enter your agent's quote.`
          : adminAvailable
            ? `Admin rate is ${adminCharge.currency} ${formatNumber(Number(adminCharge.amount), 2)}. Using your own figure.`
            : 'No admin rate is published for this port yet — enter your agent’s quote.'}
      </p>
    </div>
  );
}

function TaxField({ label, hint, line, defaultPercent, onToggle, onPercent, onBase }: TaxProps) {
  const enabled = Boolean(line?.enabled);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-display text-[13.5px] font-bold">
          <Percent className="h-4 w-4 text-brand-600" /> {label}
        </h3>
        <Switch checked={enabled} onCheckedChange={onToggle} label={`Include ${label}`} />
      </div>
      <div
        className={cn(
          'flex h-11 items-center rounded-xl border border-input bg-card shadow-sm transition-all focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15',
          !enabled && 'opacity-55'
        )}
      >
        <input
          type="number"
          inputMode="decimal"
          min={0}
          max={100}
          step="any"
          aria-label={`${label} percent`}
          disabled={!enabled}
          value={line?.percent ?? 0}
          onChange={(e) => onPercent(Math.min(100, Math.max(0, Number(e.target.value))))}
          className="h-full w-full min-w-0 flex-1 border-0 bg-transparent px-3.5 text-[15px] font-semibold outline-none"
        />
        <span className="pr-3.5 text-[13px] font-bold text-muted-foreground">%</span>
      </div>
      {onBase && enabled && (
        <div className="mt-2">
          <Select value={line?.percentBase ?? 'revenue'} onValueChange={(v) => onBase(v as PercentBase)}>
            <SelectTrigger aria-label={`${label} base`} className="h-9 text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="revenue">of sale value</SelectItem>
              <SelectItem value="purchase">of goods value (India purchase)</SelectItem>
              <SelectItem value="cif">of CIF value</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
      <p className="mt-1.5 text-[11.5px] leading-snug text-muted-foreground">
        {hint}
        {defaultPercent !== null && defaultPercent !== undefined ? ` Admin default for this market: ${defaultPercent}%.` : ''}
      </p>
    </div>
  );
}
