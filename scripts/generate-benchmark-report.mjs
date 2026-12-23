/**
 * Monthly Destination Rate & Parity Benchmark Report Generator.
 * Supports authenticated `/api/v1/maxirate/*` mode and `--public` preview mode.
 * Zero partner data — reads only anonymized shared destination indices.
 */

import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { MaxiRateClient } from '../packages/sdk-ts/src/client.mjs'

const fmtNum = (n, suffix = '') =>
  Number.isFinite(Number(n))
    ? `${Math.round(Number(n) * 10) / 10}${suffix}`
    : '—'

export function formatBenchmarkMarkdown(report) {
  const lines = [
    `# MaxiRate Destination Rate & Parity Benchmark — ${report.period}`,
    '',
    `> Generated at \`${report.generatedAt}\` via \`${report.mode}\` mode (anonymized shared index, zero partner data).`,
    '',
    '| Destination | Avg ADR (TRY) | Stop-Sale % | Parity Spread % | Peak Demand Date |',
    '| --- | ---: | ---: | ---: | --- |'
  ]

  for (const row of report.destinations) {
    lines.push(
      `| ${row.label} (\`${row.slug}\`) | ${fmtNum(row.avgAdr)} | ${fmtNum(row.avgStopSaleRatio, '%')} | ${fmtNum(row.avgParitySpreadPct, '%')} | ${row.peakDemandDate || '—'} |`
    )
  }

  lines.push('', '## Key Highlights', '')
  const withAdr = report.destinations.filter(d => Number.isFinite(d.avgAdr))
  if (withAdr.length) {
    const highest = [...withAdr].sort((a, b) => b.avgAdr - a.avgAdr)[0]
    lines.push(`- **Highest Avg ADR:** ${highest.label} (${fmtNum(highest.avgAdr)} TRY)`)
  }
  const withStop = report.destinations.filter(d => Number.isFinite(d.avgStopSaleRatio))
  if (withStop.length) {
    const tightest = [...withStop].sort((a, b) => b.avgStopSaleRatio - a.avgStopSaleRatio)[0]
    lines.push(`- **Tightest Availability:** ${tightest.label} (${fmtNum(tightest.avgStopSaleRatio, '%')} stop-sale)`)
  }
  const withSpread = report.destinations.filter(d => Number.isFinite(d.avgParitySpreadPct))
  if (withSpread.length) {
    const widest = [...withSpread].sort((a, b) => b.avgParitySpreadPct - a.avgParitySpreadPct)[0]
    lines.push(`- **Widest Parity Spread:** ${widest.label} (${fmtNum(widest.avgParitySpreadPct, '%')})`)
  }

  lines.push('', '---', 'Explore the live JSON API & request a free sandbox key: https://maxirez.com/en/maxirate-api', '')
  return lines.join('\n')
}

export async function generateBenchmarkReport({
  baseUrl = 'https://api.maxirez.com',
  apiKey = '',
  isPublic = false,
  limit = 10,
  nights = 7,
  fetchImpl = globalThis.fetch
} = {}) {
  const cleanBase = String(baseUrl).replace(/\/+$/, '')
  let destList = []
  let fetchIndex

  if (isPublic) {
    const res = await fetchImpl(`${cleanBase}/api/public/maxirate/destinations?limit=${limit}`)
    if (!res.ok) throw new Error(`Failed to list public destinations: HTTP ${res.status}`)
    const payload = await res.json()
    destList = payload?.data?.items || []
    fetchIndex = async slug => {
      const r = await fetchImpl(
        `${cleanBase}/api/public/maxirate/benchmark/${encodeURIComponent(slug)}?nights=${nights}`
      )
      if (!r.ok) return null
      const p = await r.json()
      return p?.data || null
    }
  } else {
    const client = new MaxiRateClient({ apiKey, baseUrl: cleanBase, fetchImpl })
    const listed = await client.listDestinations({ limit })
    destList = listed?.items || []
    fetchIndex = async slug => {
      try {
        return await client.getDestinationIndex(slug, { nights })
      } catch {
        return null
      }
    }
  }

  const destinations = []
  for (const d of destList) {
    if (!d?.slug) continue
    const idx = await fetchIndex(d.slug)
    const s = idx?.summary || {}
    destinations.push({
      slug: d.slug,
      label: [d.city, d.label].filter(Boolean).join(' · ') || d.slug,
      avgAdr: Number.isFinite(Number(s.avgAdr)) ? Number(s.avgAdr) : null,
      avgStopSaleRatio: Number.isFinite(Number(s.avgStopSaleRatio)) ? Number(s.avgStopSaleRatio) : null,
      avgParitySpreadPct: Number.isFinite(Number(s.avgParitySpreadPct)) ? Number(s.avgParitySpreadPct) : null,
      peakDemandDate: s.peakDemandDate || null
    })
  }

  const now = new Date()
  const report = {
    period: now.toISOString().slice(0, 7),
    mode: isPublic ? 'public' : 'authenticated',
    generatedAt: now.toISOString(),
    destinations
  }
  return { report, markdown: formatBenchmarkMarkdown(report) }
}

function parseArgs(argv) {
  const opts = { isPublic: false, limit: 10, nights: 7, outDir: '' }
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--public') opts.isPublic = true
    else if (a === '--base-url') opts.baseUrl = argv[++i]
    else if (a === '--api-key') opts.apiKey = argv[++i]
    else if (a === '--limit') opts.limit = Number(argv[++i]) || 10
    else if (a === '--nights') opts.nights = Number(argv[++i]) || 7
    else if (a === '--out-dir') opts.outDir = argv[++i]
  }
  return opts
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = parseArgs(process.argv.slice(2))
  const apiKey = args.apiKey || process.env.MAXIRATE_API_KEY || ''
  generateBenchmarkReport({
    baseUrl: args.baseUrl || process.env.MAXIRATE_BASE_URL || 'https://api.maxirez.com',
    apiKey,
    isPublic: args.isPublic,
    limit: args.limit,
    nights: args.nights
  })
    .then(({ report, markdown }) => {
      if (args.outDir) {
        fs.mkdirSync(args.outDir, { recursive: true })
        fs.writeFileSync(path.join(args.outDir, `benchmark-${report.period}.json`), JSON.stringify(report, null, 2))
        fs.writeFileSync(path.join(args.outDir, `benchmark-${report.period}.md`), markdown)
      } else {
        process.stdout.write(markdown)
      }
    })
    .catch(err => {
      process.stderr.write(`ERROR: ${err?.message || err}\n`)
      process.exit(1)
    })
}
