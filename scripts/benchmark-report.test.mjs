import assert from 'node:assert/strict'
import http from 'node:http'
import { describe, it } from 'node:test'
import { formatBenchmarkMarkdown, generateBenchmarkReport } from './generate-benchmark-report.mjs'

describe('generate-benchmark-report', () => {
  it('generates Markdown and JSON reports in both authenticated and public modes', async () => {
    const server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      if (req.url.startsWith('/api/public/maxirate/destinations') || req.url.startsWith('/api/v1/maxirate/destinations?')) {
        res.end(
          JSON.stringify({
            success: true,
            data: {
              items: [
                { slug: 'antalya-belek', city: 'Antalya', label: 'Belek' },
                { slug: 'antalya-side', city: 'Antalya', label: 'Side' }
              ]
            }
          })
        )
        return
      }
      if (req.url.includes('antalya-belek')) {
        res.end(
          JSON.stringify({
            success: true,
            data: {
              summary: {
                avgAdr: 14500,
                avgStopSaleRatio: 18.2,
                avgParitySpreadPct: 4.5,
                peakDemandDate: '2027-07-20'
              }
            }
          })
        )
        return
      }
      res.end(
        JSON.stringify({
          success: true,
          data: {
            summary: {
              avgAdr: 9200,
              avgStopSaleRatio: 11.4,
              avgParitySpreadPct: 6.1,
              peakDemandDate: '2027-07-24'
            }
          }
        })
      )
    })

    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    const { port } = server.address()
    const baseUrl = `http://127.0.0.1:${port}`

    try {
      const pub = await generateBenchmarkReport({ baseUrl, isPublic: true, limit: 2, nights: 7 })
      assert.equal(pub.report.mode, 'public')
      assert.equal(pub.report.destinations.length, 2)
      assert.match(pub.markdown, /Antalya · Belek/)
      assert.match(pub.markdown, /Highest Avg ADR:.*Belek/)
      assert.match(pub.markdown, /Widest Parity Spread:.*Side/)

      const auth = await generateBenchmarkReport({ baseUrl, apiKey: 'demo_key', isPublic: false, limit: 2 })
      assert.equal(auth.report.mode, 'authenticated')
      assert.equal(auth.report.destinations[0].avgAdr, 14500)

      const md = formatBenchmarkMarkdown(auth.report)
      assert.match(md, /\| Destination \| Avg ADR \(TRY\) \|/)
    } finally {
      await new Promise(resolve => server.close(resolve))
    }
  })
})
