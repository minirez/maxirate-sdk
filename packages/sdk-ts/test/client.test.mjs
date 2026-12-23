import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { MaxiRateApiError, MaxiRateClient } from '../src/client.mjs'

describe('MaxiRateClient (TypeScript/JS SDK)', () => {
  it('validates constructor options', () => {
    assert.throws(() => new MaxiRateClient({ apiKey: '' }), /non-empty apiKey/)
    assert.throws(
      () => new MaxiRateClient({ apiKey: 'demo_key', baseUrl: 'ftp://invalid.example' }),
      /http/
    )
  })

  it('calls all 5 Data API endpoints with Bearer auth and unwraps success envelope', async () => {
    const calls = []
    const fetchImpl = async (url, init) => {
      calls.push({ url: String(url), init })
      return new Response(JSON.stringify({ success: true, data: { ok: true, path: String(url) } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const client = new MaxiRateClient({
      apiKey: 'demo_token_123',
      baseUrl: 'https://api.maxirez.com/api/v1/maxirate/',
      fetchImpl
    })

    const r1 = await client.searchProperties({ city: 'Antalya', stars: 5, page: 1, limit: 10, area: '' })
    assert.equal(r1.ok, true)
    assert.equal(
      calls[0].url,
      'https://api.maxirez.com/api/v1/maxirate/properties/search?city=Antalya&stars=5&page=1&limit=10'
    )
    assert.equal(calls[0].init.headers.Authorization, 'Bearer demo_token_123')

    await client.getLiveRates({ propertyId: 'abc123', checkIn: '2027-07-15', nights: 7 })
    assert.equal(calls[1].init.method, 'POST')
    assert.equal(calls[1].url, 'https://api.maxirez.com/api/v1/maxirate/rates/live')
    assert.deepEqual(JSON.parse(calls[1].init.body), {
      propertyId: 'abc123',
      checkIn: '2027-07-15',
      nights: 7
    })

    await client.listDestinations({ city: 'Antalya', limit: 5 })
    assert.equal(
      calls[2].url,
      'https://api.maxirez.com/api/v1/maxirate/destinations?city=Antalya&limit=5'
    )

    await client.getDestinationIndex('antalya-belek', { from: '2027-07-01', nights: 7 })
    assert.equal(
      calls[3].url,
      'https://api.maxirez.com/api/v1/maxirate/destinations/antalya-belek/index?from=2027-07-01&nights=7'
    )

    await client.getQuota()
    assert.equal(calls[4].url, 'https://api.maxirez.com/api/v1/maxirate/quota')
  })

  it('throws MaxiRateApiError on 401 and 429 rate-limit envelopes', async () => {
    const client401 = new MaxiRateClient({
      apiKey: 'bad',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({ success: false, message: 'INVALID_API_KEY', requestId: 'req-1' }),
          { status: 401 }
        )
    })
    await assert.rejects(
      () => client401.getQuota(),
      err => {
        assert.ok(err instanceof MaxiRateApiError)
        assert.equal(err.status, 401)
        assert.equal(err.code, 'INVALID_API_KEY')
        assert.equal(err.requestId, 'req-1')
        return true
      }
    )

    const client429 = new MaxiRateClient({
      apiKey: 'limited',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            success: false,
            error: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests',
            retryAfter: 60
          }),
          { status: 429 }
        )
    })
    await assert.rejects(
      () => client429.getLiveRates({ propertyId: 'x', checkIn: '2027-07-15' }),
      err => {
        assert.ok(err instanceof MaxiRateApiError)
        assert.equal(err.status, 429)
        assert.equal(err.code, 'RATE_LIMIT_EXCEEDED')
        assert.equal(err.retryAfter, 60)
        return true
      }
    )
  })
})
