import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { parse } from 'parse5'
import { chromium } from 'playwright-core'
const fetchFile = promisify(execFile)
const pause = promisify(setTimeout)
const papers = new Map()
let lastRequest = 0
async function arxiv(url) {
  if (url.origin !== 'https://arxiv.org' || !url.pathname.startsWith('/html/'))
    throw Error('Unexpected arXiv URL')
  await pause(Math.max(0, 3100 - (Date.now() - lastRequest)))
  lastRequest = Date.now()
  const { stdout } = await fetchFile(
    'curl',
    [
      '-q',
      '--fail',
      '--silent',
      '--show-error',
      '--max-time',
      '35',
      '--max-filesize',
      '20000000',
      '--proto',
      '=https',
      url.href,
    ],
    { encoding: 'buffer', maxBuffer: 20000000 },
  )
  return stdout
}
const attr = (n, k) => n.attrs?.find((a) => a.name === k)?.value || ''
function* descend(n) {
  yield n
  for (const child of n.childNodes || []) yield* descend(child)
}
function plain(n) {
  return [...descend(n)]
    .filter((node) => node.nodeName === '#text')
    .map((node) => node.value)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}
export async function paperFigure(id, no) {
  if (!/^\d{4}\.\d{4,5}(?:v[1-9]\d*)?$/.test(id) || !Number.isInteger(no) || no < 1)
    throw Error('Expected an arXiv id and figure number')
  const page = new URL('https://arxiv.org/html/' + id)
  if (!papers.has(id)) papers.set(id, parse((await arxiv(page)).toString('utf8')))
  const nodes = [...descend(papers.get(id))]
  const fig = nodes.find((n) => n.tagName === 'figure' && attr(n, 'id').endsWith('.F' + no))
  if (!fig) throw Error('Figure not found in arXiv HTML. Provide a local file instead.')
  const images = [...descend(fig)].filter((n) => n.tagName === 'img')
  // Some title-page teasers precede an otherwise empty figure with only a caption.
  if (!images.length && no === 1) {
    const siblings = fig.parentNode.childNodes.filter((n) => n.tagName)
    const prev = siblings[siblings.indexOf(fig) - 1]
    if (prev?.tagName === 'div' && !plain(prev))
      images.push(...[...descend(prev)].filter((n) => n.tagName === 'img'))
  }
  if (images.length !== 1) throw Error('Use a local image for a multi-panel figure')
  const title = plain(nodes.find((n) => n.tagName === 'title'))
  const authors = nodes.filter((n) => attr(n, 'class').split(' ').includes('ltx_personname')).map(plain)
  const image = new URL(attr(images[0], 'src'), page)
  return { title, authors, preview: page.href + '#' + attr(fig, 'id'), bytes: await arxiv(image) }
}

export function webUrl(raw) {
  const u = new URL(raw)
  if (
    u.protocol !== 'https:' ||
    u.username ||
    u.password ||
    u.port ||
    !u.hostname.includes('.') ||
    isIP(u.hostname) ||
    /(\.local|\.localhost|\.internal)\.?$/i.test(u.hostname)
  )
    throw Error('Expected a public HTTPS URL')
  return u.href
}
// Only visit public websites listed by the local curator. Use a fresh profile and
// disable background workers, downloads and private network subrequests.
const privateAddress =
  /^(?:0|10|127|169\.254|172\.(?:1[6-9]|2\d|3[01])|192\.168|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])|22[4-9]|23\d|24\d|25[0-5])\./
export async function capture(url, poster = false) {
  let video
  const seen = new Map()
  const browser = await chromium.launch({
    ...(process.env.PG_CHROME ? { executablePath: process.env.PG_CHROME } : { channel: 'chrome' }),
    chromiumSandbox: true,
  })
  try {
    const context = await browser.newContext({
      viewport: { width: 1360, height: 850 },
      serviceWorkers: 'block',
      acceptDownloads: false,
      reducedMotion: 'reduce',
      colorScheme: 'light',
    })
    await context.routeWebSocket('**/*', (socket) => socket.close())
    await context.route('**/*', async (route) => {
      const req = route.request()
      if (req.method() !== 'GET') return route.abort()
      if (req.resourceType() === 'media') {
        if (!poster || new URL(req.url()).origin !== new URL(url).origin) return route.abort()
        video ??= req.url()
        if (req.url() !== video) return route.abort()
      }
      try {
        const host = new URL(webUrl(req.url())).hostname
        if (!seen.has(host))
          seen.set(
            host,
            lookup(host, { all: true }).then(
              (addresses) =>
                addresses.length > 0 &&
                addresses.every(({ address, family }) =>
                  family === 4 ? !privateAddress.test(address) : /^[23]/.test(address),
                ),
            ),
          )
        if (await seen.get(host)) return route.continue()
      } catch {}
      return route.abort()
    })
    const page = await context.newPage()
    const response = await page.goto(webUrl(url), { waitUntil: 'domcontentloaded', timeout: 30000 })
    if (!response?.ok() || /access denied|just a moment|not found|forbidden/i.test(await page.title()))
      throw Error('Page could not be previewed')
    await page.waitForLoadState('load', { timeout: 6500 }).catch(() => {})
    if (poster)
      await page
        .waitForFunction(() => document.querySelector('video')?.readyState >= 2, undefined, {
          timeout: 7000,
        })
        .catch(() => {})
    await pause(1250)
    return await page.screenshot({ type: 'png', animations: 'disabled', timeout: 12000 })
  } finally {
    await browser.close()
  }
}
