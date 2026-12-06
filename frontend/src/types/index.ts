export interface MarketRate {
  id?: number;
  productVarietyId?: number;
  productName?: string;
  variety?: string;
  grade?: string;
  marketName?: string;
  country?: string;
  city?: string;
  priceAmount?: number;
  currency?: string;
  pricingUnit?: string;
  packagingDetails?: string;
  originCountry?: string;
  effectiveDateTime?: string;
  lastUpdated?: string;
  dataSource?: string;
  sourceReference?: string;
  automaticallyFetched?: boolean;
  status?: string;
  updatedBy?: string;
}

export interface Product {
  id?: number;
  name?: string;
  description?: string;
  category?: string;
  status?: string;
}

export interface ProductVariety {
  id?: number;
  productId?: number;
  productName?: string;
  variety?: string;
  grade?: string;
  defaultPackagingUnit?: string;
  status?: string;
}

export interface Port {
  id?: number;
  name?: string;
  unlocode?: string;
  portType?: string;
  countryName?: string;
  cityName?: string;
  supportsContainer?: boolean;
  supportsReefer?: boolean;
  active?: boolean;
}

export interface ShippingRoute {
  id?: number;
  originPortId?: number;
  originPortName?: string;
  destinationPortId?: number;
  destinationPortName?: string;
  transitTimeDays?: number;
  operational?: boolean;
}

export interface FreightQuote {
  id?: number;
  routeId?: number;
  containerType?: string;
  amount?: number;
  currency?: string;
  source?: string;
  effectiveDate?: string;
  expiryDate?: string;
}

export interface SubscriptionPlan {
  id?: number;
  name?: string;
  description?: string;
  priceAmount?: number;
  currency?: string;
  billingCycle?: string;
  dubaiRatesAccess?: boolean;
  calculatorAccess?: boolean;
  pdfExportAccess?: boolean;
  savedCalculationsAccess?: boolean;
  active?: boolean;
}

export interface Subscription {
  id?: number;
  planId?: number;
  planName?: string;
  status?: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  active?: boolean;
}

export interface Payment {
  id?: number;
  razorpayOrderId?: string;
  amount?: number;
  currency?: string;
  status?: string;
  description?: string;
}

export interface Calculation {
  id?: number;
  referenceNumber?: string;
  product?: string;
  variety?: string;
  grade?: string;
  status?: string;
  createdAt?: string;
  totalLandedCostAed?: number;
  grossProfitAed?: number;
  profitMarginPercent?: number;
}

export interface User {
  id?: number;
  email?: string;
  role?: string;
  status?: string;
}

export interface Country {
  id?: number;
  name?: string;
  code?: string;
  currencyCode?: string;
  /** Default import VAT / GST in percent. */
  vatPercent?: number | null;
  /** Default local-agent commission in percent of sale value. */
  defaultCommissionPercent?: number | null;
  /** True when exporters can sell into this country. */
  destinationMarket?: boolean;
}

export type VesselStatus = 'SCHEDULED' | 'BOARDING' | 'SAILED' | 'ARRIVED' | 'CANCELLED';

/** A sailing, as returned by the vessels API (VesselResponse). */
export interface Vessel {
  id?: number;
  vesselName?: string;
  voyageNumber?: string;
  shippingLine?: string;
  originPortId?: number;
  originPortName?: string;
  originCountry?: string;
  destinationPortId?: number;
  destinationPortName?: string;
  destinationCountry?: string;
  containerType?: string;
  cutoffAt?: string;
  etd?: string;
  eta?: string;
  transitDays?: number;
  freightAmount?: number;
  freightCurrency?: string;
  notes?: string;
  active?: boolean;
  scheduleStatus?: 'UPCOMING' | 'CUTOFF_PASSED' | 'DEPARTED';
  /** Older field names, kept so earlier components still type-check. */
  name?: string;
  cargoCutoff?: string;
  containerTypes?: string;
  status?: VesselStatus;
}

/** A selling market (country) as returned by /markets/destinations. */
export interface DestinationMarket {
  countryId?: number;
  name?: string;
  code?: string;
  currencyCode?: string;
  vatRatePercent?: number | null;
  defaultCommissionPercent?: number | null;
  destinationEnabled?: boolean;
}

/** Latest "1 unit = N INR" rate for a currency. */
export interface ExchangeRate {
  id?: number;
  currency?: string;
  inrPerUnit?: number;
  effectiveDate?: string;
  source?: string;
}
