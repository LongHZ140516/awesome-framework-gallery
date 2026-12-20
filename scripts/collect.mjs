import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { capture, paperFigure, webUrl } from './capture.mjs'

const root = '.local-review'
const inbox = root + '/inbox'
fs.mkdirSync(inbox, { recursive: true, mode: 0o700 })
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const write = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n', { mode: 0o600 })
if (!fs.existsSync('.gallery/catalog.json')) await import('./catalog.mjs')
const catalog = read('.gallery/catalog.json')
const candidates = fs
  .readdirSync(inbox)
  .filter((x) => x.endsWith('.json'))
  .map((x) => read(inbox + '/' + x))
const hash = (data) => createHash('sha256').update(data).digest('hex')
const key = (url) =>
  url
    ?.split('#')[0]
    .replace(/\/$/, '')
    .replace(/(arxiv\.org\/abs\/[\d.]+)v\d+$/, '$1')
const links = new Set([...catalog, ...candidates].map((i) => i.kind + ':' + key(i.link || i.paper)))
const digests = new Set([...catalog, ...candidates].flatMap((i) => [i.normalized, i.digest]))
const command = process.argv[2] || 'scripts/sources.json'
if (command === 'discover') {
  const found = []
  for (const item of catalog) {
    if (!item.project || !['header', 'pipeline'].includes(item.kind)) continue
    try {
      webUrl(item.project)
    } catch {
      continue
    }
    const url = 'examples:' + key(item.project)
    if (links.has(url)) continue
    links.add(url)
    found.push({ kind: 'examples', from: item.id, url: item.project, title: item.title })
  }
  write(root + '/project-links.json', found)
  console.log(
    found.length,
    'unlisted project links in',
    root + '/project-links.json. No websites visited.',
  )
  process.exit(0)
}
const sources = read(command)
if (!Array.isArray(sources)) throw Error('Expected a JSON array')
const report = []
async function collect(row) {
  const { kind, figure } = row
  const isFigure = ['header', 'pipeline'].includes(kind)
  if (!isFigure && !['templates', 'examples', 'color', 'icon', 'repository'].includes(kind))
    throw Error('Invalid kind')
  const src = row.from ? catalog.find((i) => i.id === row.from) : null
  if (row.from && (!src || kind !== 'examples')) throw Error('Expected a paper with a project link')
  if (row.arxiv && !isFigure) throw Error('Use arXiv IDs only for figures')
  const paper = webUrl(row.arxiv ? 'https://arxiv.org/abs/' + row.arxiv : row.url || src?.project)
  const source = kind + ':' + key(paper)
  const fingerprint = hash([source, figure || '', row.file || ''].join('|'))
  if ((!isFigure && links.has(source)) || candidates.some((i) => i.fingerprint === fingerprint))
    return 'duplicate'
  let bytes,
    preview = webUrl(row.preview || paper),
    info = {}
  if (row.file) {
    const file = path.resolve(path.dirname(command), row.file)
    if (fs.statSync(file).size > 20000000) throw Error('Image file exceeds 20 MB')
    bytes = fs.readFileSync(file)
  } else if (row.arxiv) {
    info = await paperFigure(row.arxiv, figure)
    bytes = info.bytes
    preview = info.preview
  } else if (!isFigure) bytes = await capture(preview, row.poster === true)
  else throw Error('Provide arxiv + figure or a file')
  const decoder = sharp(bytes, { limitInputPixels: 24000000, failOn: 'error' })
  const meta = await decoder.metadata()
  if (!['png', 'webp', 'jpeg'].includes(meta.format) || (meta.pages || 1) > 1)
    throw Error('Expected a static PNG, JPEG or WebP')
  const image = await decoder
    .rotate()
    .flatten({ background: '#fff' })
    .resize({ width: 3200, height: 3200, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 94 })
    .toBuffer()
  const digest = hash(bytes),
    normalized = hash(image)
  if (digests.has(normalized) || digests.has(digest)) return 'duplicate'
  const title = String(row.title || info.title || src?.title || '').trim()
  if (!title) throw Error('Missing title')
  const id = randomUUID()
  const entry = {
    id,
    status: 'pending',
    collected: true,
    kind,
    title,
    paper,
    preview,
    figure,
    authors: (row.authors || info.authors || []).join(', '),
    tags: (row.tags || src?.tags || []).join(', '),
    year: String(row.year || src?.year || (row.arxiv ? '20' + row.arxiv.slice(0, 2) : '')),
    venue: row.venue || src?.venue || (row.arxiv ? 'arXiv' : ''),
    license: row.license || '',
    time: Date.now(),
    normalized,
    digest,
    fingerprint,
  }
  fs.writeFileSync(inbox + '/' + id + '.jpg', image, { mode: 0o600, flag: 'wx' })
  const file = inbox + '/' + id + '.json'
  write(file + '.tmp', entry)
  fs.renameSync(file + '.tmp', file)
  candidates.push(entry)
  links.add(source)
  digests.add(digest)
  digests.add(normalized)
  return 'pending'
}
for (const row of sources) {
  const name = row?.kind + ' ' + (row?.arxiv || row?.from || row?.url || '')
  try {
    const status = await collect(row)
    console.log(status, name)
    report.push({ name, status })
  } catch (error) {
    console.error(name, error.message)
    report.push({ name, status: 'failed', message: error.message })
    process.exitCode = 1
  }
}
write(root + '/last-collection.json', report)
console.log('Review candidates in /PaperGallery/review/. Nothing published.')
