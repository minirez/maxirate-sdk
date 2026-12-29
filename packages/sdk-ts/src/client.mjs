/**
 * Thin zero-dependency client for the MaxiRate Hospitality Data API v1.1.
 * Calls `https://api.maxirez.com/api/v1/maxirate/*` over HTTPS.
 */

export const DEFAULT_BASE_URL = 'https://api.maxirez.com'
export const API_PREFIX = '/api/v1/maxirate'
export const API_V2_PREFIX = '/api/v2/maxirate'

export class MaxiRateApiError extends Error {
  /**
   * @param {string} message
   * @param {{ status?: number, code?: string, details?: unknown, retryAfter?: number, requestId?: string }} [meta]
   */
  constructor(message, { status = 0, code = 'API_ERROR', details = null, retryAfter = null, requestId = null } = {}) {
    super(message)
    this.name = 'MaxiRateApiError'
    this.status = status
    this.code = code
    this.details = details
    this.retryAfter = retryAfter
    this.requestId = requestId
  }
}

function buildQueryString(params = {}) {
  const sp = new URLSearchParams()
  for (const [key, value] of Object.entries(params || {})) {
    if (value === undefined || value === null || value === '') continue
    sp.set(key, String(value))
  }
  const str = sp.toString()
  return str ? `?${str}` : ''
}

function normalizeBaseUrl(rawBaseUrl) {
  const base = String(rawBaseUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, '')
  if (!/^https?:\/\/[^/\s]+/i.test(base)) {
    throw new Error('MaxiRateClient baseUrl must start with http:// or https://')
  }
  return base.endsWith(API_PREFIX)
    ? base.slice(0, -API_PREFIX.length)
    : base.endsWith(API_V2_PREFIX)
      ? base.slice(0, -API_V2_PREFIX.length)
      : base
}

export class MaxiRateClient {
  /**
   * @param {{ apiKey: string, baseUrl?: string, timeoutMs?: number, fetchImpl?: typeof fetch }} options
   */
  constructor({ apiKey, baseUrl = DEFAULT_BASE_URL, timeoutMs = 25000, fetchImpl = globalThis.fetch } = {}) {
    const cleanKey = String(apiKey || '').trim()
    if (!cleanKey) {
      throw new Error('MaxiRateClient requires a non-empty apiKey')
    }
    if (typeof fetchImpl !== 'function') {
      throw new Error('MaxiRateClient requires a fetch implementation (Node 18+)')
    }
    this.apiKey = cleanKey
    this.baseUrl = normalizeBaseUrl(baseUrl)
    this.timeoutMs = Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 25000
    this.fetchImpl = fetchImpl
  }

  /**
   * @param {string} method
   * @param {string} path
   * @param {{ query?: Record<string, unknown>, body?: unknown }} [options]
   */
  async request(method, path, { query, body, prefix = API_PREFIX, rawText = false } = {}) {
    const url = `${this.baseUrl}${prefix}${path}${buildQueryString(query)}`
    const headers = {
      Accept: rawText ? '*/*' : 'application/json',
      Authorization: `Bearer ${this.apiKey}`
    }
    const init = {
      method,
      headers,
      signal: AbortSignal.timeout(this.timeoutMs)
    }
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
      init.body = JSON.stringify(body)
    }

    const res = await this.fetchImpl(url, init)
    if (rawText && res.ok) {
      return res.text()
    }
    let payload = null
    try {
      payload = await res.json()
    } catch {
      payload = null
    }

    if (!res.ok) {
      const code = String(payload?.error || payload?.message || `HTTP_${res.status}`)
      const msg = String(payload?.message || code)
      throw new MaxiRateApiError(msg, {
        status: res.status,
        code,
        details: payload?.details ?? null,
        retryAfter: typeof payload?.retryAfter === 'number' ? payload.retryAfter : null,
        requestId: payload?.requestId ?? null
      })
    }

    if (payload && typeof payload === 'object' && 'success' in payload) {
      if (payload.success === false) {
        throw new MaxiRateApiError(String(payload.message || 'API_ERROR'), {
          status: res.status,
          code: String(payload.error || payload.message || 'API_ERROR'),
          details: payload.details ?? null,
          requestId: payload.requestId ?? null
        })
      }
      return 'data' in payload ? payload.data : payload
    }
    return payload
  }

  /** GET /properties/search */
  searchProperties(params = {}) {
    return this.request('GET', '/properties/search', { query: params })
  }

  /** POST /rates/live */
  getLiveRates(body) {
    return this.request('POST', '/rates/live', { body })
  }

  /** GET /destinations */
  listDestinations(params = {}) {
    return this.request('GET', '/destinations', { query: params })
  }

  /** GET /destinations/:areaSlug/index */
  getDestinationIndex(areaSlug, params = {}) {
    const slug = String(areaSlug || '').trim()
    if (!slug) throw new Error('areaSlug is required')
    return this.request('GET', `/destinations/${encodeURIComponent(slug)}/index`, { query: params })
  }

  /** GET /quota */
  getQuota() {
    return this.request('GET', '/quota')
  }

  /** Low-level helper targeting `/api/v2/maxirate/*` */
  requestV2(method, path, options = {}) {
    return this.request(method, path, { ...options, prefix: API_V2_PREFIX })
  }

  /** GET /api/v2/maxirate/status */
  getV2Status() {
    return this.requestV2('GET', '/status')
  }

  /** POST /api/v2/maxirate/batches */
  createBatch(body) {
    return this.requestV2('POST', '/batches', { body })
  }

  /** GET /api/v2/maxirate/batches/:batchId */
  getBatch(batchId) {
    const id = String(batchId || '').trim()
    if (!id) throw new Error('batchId is required')
    return this.requestV2('GET', `/batches/${encodeURIComponent(id)}`)
  }

  /** GET /api/v2/maxirate/batches/:batchId/download */
  downloadBatch(batchId, params = {}) {
    const id = String(batchId || '').trim()
    if (!id) throw new Error('batchId is required')
    return this.requestV2('GET', `/batches/${encodeURIComponent(id)}/download`, {
      query: params,
      rawText: true
    })
  }

  /** GET /api/v2/maxirate/rates/history */
  getRateHistory(params = {}) {
    return this.requestV2('GET', '/rates/history', { query: params })
  }

  /** POST /api/v2/maxirate/packages/decompose */
  decomposePackage(body) {
    return this.requestV2('POST', '/packages/decompose', { body })
  }

  /** POST /api/v2/maxirate/billing/checkout (defaults to Maxirez virtual POS) */
  createCheckout(body = {}) {
    return this.requestV2('POST', '/billing/checkout', {
      body: { ...body, provider: body?.provider || 'maxirez_pos' }
    })
  }
}

export default MaxiRateClient
