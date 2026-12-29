export interface MaxiRateClientOptions {
  apiKey: string
  baseUrl?: string
  timeoutMs?: number
  fetchImpl?: typeof fetch
}

export class MaxiRateApiError extends Error {
  status: number
  code: string
  details: unknown
  retryAfter: number | null
  requestId: string | null
  constructor(
    message: string,
    meta?: {
      status?: number
      code?: string
      details?: unknown
      retryAfter?: number | null
      requestId?: string | null
    }
  )
}

export interface PropertySearchParams {
  q?: string
  city?: string
  area?: string
  countryCode?: string
  stars?: number
  giataId?: string
  expediaId?: string
  bookingSlug?: string
  googleEntityId?: string
  page?: number
  limit?: number
}

export interface PropertySearchItem {
  propertyId: string
  name: string
  city: string
  district: string
  area: string
  areaSlug: string | null
  countryCode: string
  stars: number | null
  geo: { lat: number; lng: number } | null
  rating: number | null
  reviewCount: number
  externalIds: {
    giataId?: string
    googleEntityId?: string
    expediaId?: string
    bookingSlug?: string
    tripadvisorId?: string
  }
  channelCount: number
  activeChannels: string[]
  markets: string[]
}

export interface PropertySearchResponse {
  items: PropertySearchItem[]
  pagination: {
    page: number
    limit: number
    total: number
    hasMore: boolean
  }
}

export interface LiveRatesRequest {
  propertyId: string
  checkIn: string
  nights?: number
  adults?: number
  children?: number[]
  productType?: 'hotel' | 'package'
  markets?: string[]
  channels?: string[]
  posCountry?: string
  deviceType?: 'desktop' | 'mobile'
  departure?: string
  maxCacheAgeHours?: number
  allowLive?: boolean
}

export interface ExternalOffer {
  roomName?: string
  price?: number
  originalPrice?: number
  sourcePrice?: number
  sourceCurrency?: string
  board?: string
  boardCode?: string
  seller?: string
  sellerKey?: string
  refundable?: boolean
  cancellationDeadline?: string
  paymentType?: string
  rateClass?: string
  deviceType?: string
  posCountry?: string
  taxIncluded?: boolean
  taxAmount?: number
  transferIncluded?: boolean
  flight?: Record<string, unknown>
}

export interface ParityGroupSummary {
  pricedChannels: number
  closedChannels: number
  minPrice: number | null
  maxPrice: number | null
  medianPrice: number | null
  cheapestChannel: string | null
  highestChannel: string | null
  spreadPct: number | null
  parityStatus: 'ok' | 'gap_minor' | 'gap_major' | 'insufficient'
}

export interface LiveRatesResponse {
  property: Record<string, unknown>
  stay: Record<string, unknown>
  channels: Array<{
    channel: string
    name: string
    market: string
    priceType: 'hotel' | 'package'
    status: string
    source: 'cache' | 'live'
    minPrice: number | null
    currency: string
    sourceCurrency?: string | null
    offersCount: number
    offers: ExternalOffer[]
    checkedAt: string | null
  }>
  skippedChannels: Array<{ channel: string; reason: string }>
  summary: {
    channelsRequested: number
    channelsReturned: number
    pricedChannels: number
    closedChannels: number
    cacheHits: number
    liveFetches: number
    currency: string
    hotel: ParityGroupSummary
    package: ParityGroupSummary
  }
  generatedAt: string
}

export interface DestinationsResponse {
  items: Array<{
    slug: string | null
    key: string
    city: string
    label: string
    sourcesCount: number
    lastScanAt: string | null
  }>
  total?: number
}

export interface DestinationIndexParams {
  from?: string
  to?: string
  nights?: number
}

export interface DestinationIndexResponse {
  destination: {
    slug: string | null
    key: string
    city: string
    label: string
    sourcesCount: number
    lastScanAt: string | null
  }
  stay: Record<string, unknown>
  summary: {
    datesCount: number
    avgAdr: number | null
    avgStopSaleRatio: number | null
    avgParitySpreadPct: number | null
    peakDemandDate: string | null
    peakDemandScore: number | null
  }
  series: Array<Record<string, unknown>>
}

export interface QuotaStatus {
  month: string
  used: number
  limit: number
  hardLimit: number
  graceLimit: number
  unlimited: boolean
  remaining: number | null
  remainingHard: number | null
  percent: number
  hardPercent: number
  status: 'ok' | 'warning' | 'grace' | 'blocked' | 'unlimited'
  inGrace: boolean
  blocked: boolean
}

export declare const DEFAULT_BASE_URL: string
export declare const API_PREFIX: string
export declare const API_V2_PREFIX: string

export interface MaxiRateBatchRequest {
  items: Array<Record<string, unknown>>
  format?: 'ndjson' | 'json' | 'parquet_manifest'
  webhookUrl?: string
  includeTierB?: boolean
}

export interface PackageDecomposeRequest {
  origin: string
  destination: string
  checkIn: string
  nights?: number
  packageTotal: number
  flightPerPerson?: number
  adults?: number
}

export interface RateHistoryParams {
  hotelId: string
  checkIn?: string
  days?: number
  includeTierB?: boolean
}

export interface CheckoutRequest {
  planTier: 'daas_starter' | 'daas_growth' | 'daas_enterprise'
  customerEmail: string
  customerName?: string
  billingInterval?: 'monthly' | 'annual'
  provider?: 'maxirez_pos' | 'stripe' | 'paddle'
  createPaymentLink?: boolean
  successUrl?: string
  cancelUrl?: string
}

export declare class MaxiRateClient {
  readonly apiKey: string
  readonly baseUrl: string
  readonly timeoutMs: number
  constructor(options: MaxiRateClientOptions)
  request<T = unknown>(
    method: string,
    path: string,
    options?: {
      query?: Record<string, unknown>
      body?: unknown
      prefix?: string
      rawText?: boolean
    }
  ): Promise<T>
  requestV2<T = unknown>(
    method: string,
    path: string,
    options?: { query?: Record<string, unknown>; body?: unknown; rawText?: boolean }
  ): Promise<T>
  searchProperties(params?: PropertySearchParams): Promise<PropertySearchResponse>
  getLiveRates(body: LiveRatesRequest): Promise<LiveRatesResponse>
  listDestinations(params?: { city?: string; limit?: number }): Promise<DestinationsResponse>
  getDestinationIndex(
    areaSlug: string,
    params?: DestinationIndexParams
  ): Promise<DestinationIndexResponse>
  getQuota(): Promise<QuotaStatus>
  getV2Status(): Promise<Record<string, unknown>>
  createBatch(body: MaxiRateBatchRequest): Promise<Record<string, unknown>>
  getBatch(batchId: string): Promise<Record<string, unknown>>
  downloadBatch(batchId: string, params?: { format?: string }): Promise<string>
  getRateHistory(params: RateHistoryParams): Promise<Array<Record<string, unknown>>>
  decomposePackage(body: PackageDecomposeRequest): Promise<Record<string, unknown>>
  createCheckout(body: CheckoutRequest): Promise<Record<string, unknown>>
}

export default MaxiRateClient
