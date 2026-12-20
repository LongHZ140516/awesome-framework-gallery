// Local-only preview. Public assets come exclusively from the production build.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes, randomUUID, createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createGzip } from 'node:zlib'
import sharp from 'sharp'
import yaml from 'js-yaml'

const base = '/PaperGallery/'
const port = Number(process.env.PORT || 4321)
const root = path.resolve('dist')
const privateDir = path.resolve('.local-review')
const reviewer = process.env.REVIEW_EMAIL || 'papergallery@163.com'
const outbox = privateDir + '/outbox'
const inbox = privateDir + '/inbox'
const keyfile = privateDir + '/access.txt'
if (!fs.existsSync(root + '/index.html')) throw Error('Run npm run build first.')
for (const dir of [privateDir, outbox, inbox]) fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
if (!fs.existsSync(keyfile))
  fs.writeFileSync(keyfile, randomBytes(18).toString('base64url'), { mode: 0o600, flag: 'wx' })
const uid = () => randomBytes(32).toString('base64url')
const sessions = new Map()
const hosts = new Set(['localhost:' + port, '127.0.0.1:' + port])
let processing = false
const sha = (data) => createHash('sha256').update(data).digest('hex')
const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const list = () =>
  fs
    .readdirSync(inbox)
    .filter((f) => f.endsWith('.json'))
    .map((f) => json(inbox + '/' + f))
    .sort((a, b) => b.time - a.time)
const persist = (entry) => {
  const file = inbox + '/' + entry.id + '.json'
  fs.writeFileSync(file + '.tmp', JSON.stringify(entry, null, 2), { mode: 0o600 })
  fs.renameSync(file + '.tmp', file)
}
function notify(to, subject, text) {
  const message = [
    'To: ' + to,
    'Subject: ' + subject,
    'Content-Type: text/plain; charset=utf-8',
    '',
    text,
  ].join('\r\n')
  fs.writeFileSync(outbox + '/' + Date.now() + '-' + randomUUID() + '.eml', message, { mode: 0o600 })
}
const quotas = new Map()
function throttle(key, limit) {
  const stamps = (quotas.get(key) || []).filter((t) => Date.now() - t < 60000)
  if (stamps.length >= limit) fail(429, 'Please wait one minute before retrying.')
  quotas.set(key, [...stamps, Date.now()])
}
function fail(status, message) {
  throw Object.assign(Error(message), { status })
}
async function body(req, limit) {
  if (Number(req.headers['content-length']) > limit) fail(413, 'File is too large.')
  const pieces = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) fail(413, 'File is too large.')
    pieces.push(chunk)
  }
  return Buffer.concat(pieces)
}
async function parse(req) {
  const buffer = await body(req, 16 * 1024)
  try {
    const data = JSON.parse(buffer)
    if (data && typeof data === 'object') return data
  } catch {}
  fail(400, 'Invalid request.')
}
const webPaths = new Map([
  ['examples', 'project/examples'],
  ['templates', 'project/templates'],
  ['color', 'tools/colors'],
  ['icon', 'tools/icons'],
  ['repository', 'tools/repository'],
])
function fields(input, collectedKind) {
  const value = (key, max = 300, optional = false) => {
    const text = String(input[key] ?? '').trim()
    if ((!optional && !text) || text.length > max || /[\u0000-\u001f]/.test(text))
      fail(400, 'Check the ' + key + ' field.')
    return text
  }
  const paper = value('paper', 1000)
  if (
    !URL.canParse(paper) ||
    !['https:', 'http:'].includes(new URL(paper).protocol) ||
    new URL(paper).username ||
    new URL(paper).password
  )
    fail(400, 'Enter a public paper URL.')
  const kind = value('kind')
  const figure = ['header', 'pipeline'].includes(kind)
  if (!figure && !(kind === collectedKind && webPaths.has(kind))) fail(400, 'Invalid category.')
  if (webPaths.has(collectedKind) && kind !== collectedKind) fail(400, 'Category mismatch.')
  const hasPublication = figure || kind === 'examples'
  const year = value('year', 4, !hasPublication)
  if (hasPublication && !/^(19|20)\d\d$/.test(year)) fail(400, 'Check publication year.')
  const authors = value('authors', 1000, !figure)
  if (figure && !authors.replace(/[,\s]/g, '')) fail(400, 'Authors are required.')
  return {
    title: value('title'),
    authors,
    paper,
    kind,
    year,
    venue: value('venue', 80, !hasPublication),
    license: value('license', 120),
    tags: value('tags', 200, true),
  }
}
async function submit(req) {
  throttle('upload', 12)
  const buffer = await body(req, 8 * 1024 * 1024 + 32 * 1024)
  let form
  try {
    form = await new Response(buffer, {
      headers: { 'content-type': req.headers['content-type'] },
    }).formData()
  } catch {
    fail(400, 'Expected a form with an image.')
  }
  const data = Object.fromEntries(form)
  const meta = fields(data)
  if (
    data.permission !== 'yes' ||
    typeof data.email !== 'string' ||
    data.email.length > 254 ||
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(data.email)
  )
    fail(400, 'Check email and permission.')
  if (!data.file?.size || data.file.size > 8 * 1024 * 1024)
    fail(400, 'Choose a JPG, PNG or WebP up to 8 MB.')
  const image = Buffer.from(await data.file.arrayBuffer())
  const digest = sha(image)
  if (json('.gallery/catalog.json').some((i) => i.digest === digest))
    fail(409, 'This image is already in the gallery.')
  let safe
  try {
    const decoder = sharp(image, { limitInputPixels: 24000000, failOn: 'error' })
    const info = await decoder.metadata()
    if (!['jpeg', 'png', 'webp'].includes(info.format) || (info.pages || 1) > 1) throw Error()
    safe = await decoder
      .rotate()
      .flatten({ background: '#fff' })
      .resize({ width: 3600, height: 3600, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 94 })
      .toBuffer()
  } catch {
    fail(400, 'Use a valid static JPEG, PNG or WebP up to 24 megapixels.')
  }
  const normalized = sha(safe)
  if (
    list().some(
      (i) =>
        ['pending', 'approved'].includes(i.status) &&
        (i.digest === digest || i.normalized === normalized),
    )
  )
    fail(409, 'Already submitted.')
  const id = randomUUID()
  const entry = {
    id,
    ...meta,
    email: data.email,
    time: Date.now(),
    permission: true,
    status: 'pending',
    digest,
    normalized,
  }
  fs.writeFileSync(inbox + '/' + id + '.jpg', safe, { flag: 'wx', mode: 0o600 })
  persist(entry)
  notify(
    reviewer,
    'Paper Gallery | New submission',
    meta.title + '\nhttp://127.0.0.1:' + port + base + 'review/#' + id,
  )
  return { id }
}

async function publish(entry) {
  // Only validated fields and a re-encoded JPEG may enter the source tree.
  const { kind } = entry
  const figure = !webPaths.has(kind)
  const paper = figure || kind === 'examples'
  const collection = figure ? 'images' : paper || kind === 'templates' ? 'project_page' : 'tools'
  const name = (entry.collected ? 'Collected_' : 'Submission_') + entry.id
  const md = ['src/content', collection, kind, paper ? 'paper' : 'web', name + '.md'].join('/')
  const image = [
    'public',
    collection === 'project_page' ? 'project' : collection,
    kind,
    name + '.jpg',
  ].join('/')
  const route = figure ? 'images/' + kind + '-' + name : webPaths.get(kind)
  const split = (text) =>
    text
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean)
  const metadata = {
    ...(paper
      ? { title: entry.title, year: entry.year, conference: entry.venue }
      : { name: entry.title }),
    ...(figure ? { authors: split(entry.authors), paper: entry.paper } : { link: entry.paper }),
    license: entry.license,
    tags: split(entry.tags),
    image: name + '.jpg',
    addedAt: Math.floor(Date.now() / 1000),
  }
  if (
    json('.gallery/catalog.json').some(
      (i) =>
        i.digest === entry.normalized ||
        i.digest === entry.digest ||
        (!figure && i.kind === kind && i.link === entry.paper),
    )
  )
    fail(409, 'Resource already exists.')
  if (sha(fs.readFileSync(inbox + '/' + entry.id + '.jpg')) !== entry.normalized)
    fail(409, 'Preview changed. Submit it again.')
  const content =
    '---\n' + yaml.dump(metadata, { lineWidth: -1, forceQuotes: true, quotingType: '"' }) + '---\n'
  const next = privateDir + '/build-' + randomUUID()
  const old = privateDir + '/previous-' + randomUUID()
  const run = promisify(execFile)
  if (fs.existsSync(md) || fs.existsSync(image)) fail(409, 'Existing files require review.')
  fs.copyFileSync(inbox + '/' + entry.id + '.jpg', image, fs.constants.COPYFILE_EXCL)
  try {
    fs.writeFileSync(md, content, { flag: 'wx' })
    await run(process.execPath, ['scripts/catalog.mjs'])
    await run(process.execPath, ['node_modules/astro/astro.js', 'build', '--outDir', next], {
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', PG_LOCAL_REVIEW: '1' },
    })
    if (!fs.existsSync(next + '/' + route + '/index.html')) throw Error('Page not generated')
    fs.renameSync(root, old)
    try {
      fs.renameSync(next, root)
    } catch (e) {
      fs.renameSync(old, root)
      throw e
    }
    fs.rm(old, { recursive: true, force: true }, () => {})
  } catch (error) {
    fs.rmSync(image, { force: true })
    fs.rmSync(md, { force: true })
    fs.rmSync(next, { recursive: true, force: true })
    await run(process.execPath, ['scripts/catalog.mjs'])
    throw error
  }
  return base + route + '/'
}
async function api(req, res, route) {
  res.setHeader('Cache-Control', 'private, no-store')
  const post = req.method === 'POST'
  if (post && req.headers.origin !== 'http://' + req.headers.host) fail(403, 'Origin denied.')
  if (req.method === 'GET' && route === 'status') return { mode: 'local' }
  if (post && route === 'submit') return submit(req)
  if (post && route === 'receipt') {
    throttle('receipt', 30)
    const { id, email } = await parse(req)
    const entry = list().find((row) => !row.collected && row.id === id)
    if (
      !entry ||
      !entry.email ||
      typeof email !== 'string' ||
      entry.email.toLowerCase() !== email.trim().toLowerCase()
    )
      fail(404, 'Check your reference and email.')
    const { status, title, note, page } = entry
    // The contributor never gets the queue record, original file or reviewer credentials.
    const revision = status === 'returned' ? fields(entry) : undefined
    return { status, title, note, page, revision }
  }
  const session = req.headers.cookie
    ?.split('; ')
    .find((c) => c.startsWith('pg_session='))
    ?.slice(11)
  const cookie = (id) =>
    res.setHeader(
      'Set-Cookie',
      'pg_session=' +
        id +
        '; HttpOnly; SameSite=Strict; Path=' +
        base +
        'api/; Max-Age=' +
        (id ? 28800 : 0),
    )
  if (post && route === 'login') {
    throttle('login', 10)
    const { key } = await parse(req)
    if (!key || key !== fs.readFileSync(keyfile, 'utf8').trim()) fail(401, 'Invalid review key.')
    const id = uid()
    sessions.set(id, Date.now() + 28800000)
    cookie(id)
    return { ok: true }
  }
  if (!(sessions.get(session) > Date.now())) fail(401, 'Sign in to review.')
  if (post && route === 'logout') {
    sessions.delete(session)
    cookie('')
    return { ok: true }
  }
  if (!post && route === 'queue') return list()
  if (!post && /^image\/[\da-f-]{36}$/.test(route)) {
    const file = inbox + '/' + route.slice(6) + '.jpg'
    if (!fs.existsSync(file)) fail(404, 'Image unavailable.')
    res.setHeader('Content-Type', 'image/jpeg')
    res.end(fs.readFileSync(file))
    return
  }
  if (post && route === 'decide') {
    const data = await parse(req)
    if (processing) fail(409, 'Another review is running.')
    const item = list().find((i) => i.id === data.id)
    if (item?.status !== 'pending') fail(409, 'Submission is no longer pending.')
    if (!['approved', 'returned', 'rejected'].includes(data.status)) fail(400, 'Choose an action.')
    const note = String(data.note || '')
      .trim()
      .slice(0, 1000)
    if (data.status === 'returned' && !note) fail(400, 'Describe the changes needed.')
    processing = true
    try {
      if (item.collected && data.status === 'returned') fail(400, 'Local collections have no submitter.')
      if (data.status === 'approved') {
        if (item.collected && data.permission !== 'yes')
          fail(400, 'Confirm the rights for this preview.')
        Object.assign(item, fields(data, item.collected ? item.kind : undefined))
        item.page = await publish(item)
      }
      item.status = data.status
      item.note = note
      persist(item)
      if (!item.collected)
        notify(
          item.email,
          'Paper Gallery | ' + item.status,
          item.title +
            '\nReference: ' +
            item.id +
            '\n' +
            note +
            (item.page ? '\nhttp://127.0.0.1:' + port + item.page : ''),
        )
      return { ok: true, page: item.page }
    } finally {
      processing = false
    }
  }
  fail(404, 'Unknown endpoint.')
}
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
function send(res, status, data) {
  if (!res.writableEnded)
    res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data))
}
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  try {
    if (!hosts.has(req.headers.host)) fail(403, 'Invalid host.')
    const pathname = new URL(req.url, 'http://localhost').pathname
    if (pathname === '/' || pathname === base.slice(0, -1))
      return res.writeHead(302, { Location: base }).end()
    if (!pathname.startsWith(base)) fail(404, 'Not found.')
    const rel = decodeURIComponent(pathname.slice(base.length))
    if (rel.startsWith('api/')) return send(res, 200, await api(req, res, rel.slice(4)))
    if (!['GET', 'HEAD'].includes(req.method)) fail(405, 'Method not allowed.')
    const file = path.resolve(root, rel)
    if (!(file === root || file.startsWith(root + path.sep))) fail(404, 'Not found.')
    const stat = fs.statSync(file, { throwIfNoEntry: false })
    if (!stat) fail(404, 'Not found.')
    if (stat.isDirectory() && !pathname.endsWith('/'))
      return res.writeHead(302, { Location: pathname + '/' }).end()
    const dest = stat.isDirectory() ? file + '/index.html' : file
    const ext = path.extname(dest)
    if (!types[ext] || !fs.existsSync(dest)) fail(404, 'Not found.')
    res.setHeader('Content-Type', types[ext])
    res.setHeader(
      'Cache-Control',
      rel.startsWith('_astro/') || /^media\/[a-f0-9]{20}/.test(rel)
        ? 'public, max-age=31536000, immutable'
        : 'no-cache',
    )
    if (req.method === 'HEAD') return res.end()
    const stream = fs.createReadStream(dest)
    stream.on('error', () => res.destroy())
    if (
      ['.html', '.css', '.js', '.json'].includes(ext) &&
      req.headers['accept-encoding']?.includes('gzip')
    ) {
      res.setHeader('Content-Encoding', 'gzip')
      res.setHeader('Vary', 'Accept-Encoding')
      stream.pipe(createGzip()).pipe(res)
    } else stream.pipe(res)
  } catch (e) {
    if (!e.status) console.error(e.message)
    send(res, e.status || 500, {
      error: e.status ? e.message : 'Could not process request. Check the preview log.',
    })
  }
})
server.listen(port, '127.0.0.1', () =>
  console.log('Paper Gallery: http://127.0.0.1:' + port + base + '\nLocal review key: ' + keyfile),
)
