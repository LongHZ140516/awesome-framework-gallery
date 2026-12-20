import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import yaml from 'js-yaml'
import { Vibrant } from 'node-vibrant/node'

const output = 'public/media'
for (const dir of [output, '.gallery']) fs.mkdirSync(dir, { recursive: true })
const hash = (data) => createHash('sha256').update(data).digest('hex')
const readCache = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {})
const cache = readCache('.gallery/derivatives.json')
const dates = {}
if (fs.existsSync('.git')) {
  const lines = execFileSync(
    'git',
    ['log', '--diff-filter=A', '--format=@%ct', '--name-only', '--', 'src/content'],
    { encoding: 'utf8' },
  )
  let time = 0
  for (const line of lines.split('\n')) {
    if (line.startsWith('@')) time = Number(line.slice(1))
    else if (line) dates[line] ??= time
  }
}
const files = fs
  .readdirSync('src/content', { recursive: true })
  .filter((f) => f.endsWith('.md'))
  .sort()
const entries = []
const blank = 'project_page/templates/web/template.md'
// Estimate the area around each swatch on a small thumbnail. Suppress the
// white margin and black labels so sparse accents don't dominate the ranking.
async function colorCoverage(thumb, palette) {
  const pixels = await sharp(thumb).resize(80, 80, { fit: 'fill' }).removeAlpha().raw().toBuffer()
  const swatches = palette.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)))
  const counts = swatches.map(() => 0)
  let included = 0
  for (let i = 0; i < pixels.length; i += 3) {
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2]
    if (Math.min(r, g, b) > 241 || Math.max(r, g, b) < 30) continue
    included++
    let best = 55 * 55,
      index = -1
    for (let k = 0; k < swatches.length; k++) {
      const [x, y, z] = swatches[k]
      const d = (x - r) ** 2 + (y - g) ** 2 + (z - b) ** 2
      if (d < best) {
        index = k
        best = d
      }
    }
    if (index >= 0) counts[index]++
  }
  return counts.map((n) => Math.round((1000 * n) / Math.max(included, 1)))
}
async function getSwatches(buffer) {
  const palette = []
  const sample = await sharp(buffer).resize({ width: 180 }).png().toBuffer()
  const colors = await Vibrant.from(sample).quality(1).getPalette()
  for (const tone of ['Vibrant', 'LightVibrant', 'DarkVibrant', 'Muted', 'LightMuted', 'DarkMuted']) {
    if (colors[tone]) palette.push(colors[tone].hex)
  }
  return palette
}

async function prepare(file) {
  const [collection, kind] = file.split('/')
  const name = path.basename(file, '.md')
  const source = 'src/content/' + file
  const [, front, body] = fs.readFileSync(source, 'utf8').split(/^---[ \t]*\r?$/m)
  const data = yaml.load(front)
  if (file === blank && !data.name) return
  const folder = collection === 'project_page' ? 'project' : collection
  const image = [folder, kind, data.image].join('/')
  if (!data.image || path.basename(data.image) !== data.image) throw Error(source)
  const input = fs.readFileSync('public/' + image)
  const digest = hash(input)
  const key = digest.slice(0, 20)
  const thumb = output + '/' + key + '.webp'
  const preview = output + '/' + key + '-large.webp'
  const figure = folder === 'images'
  if (!cache[key] || !fs.existsSync(thumb) || !fs.existsSync(preview)) {
    const original = sharp(input).rotate()
    const { width, height } = await original.metadata()
    const buffer = await original
      .clone()
      .resize({ width: 640, height: 800, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 83 })
      .toBuffer()
    fs.writeFileSync(thumb, buffer)
    await original
      .resize({ width: 1600, height: 1400, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88 })
      .toFile(preview)
    const palette = figure ? await getSwatches(buffer) : []
    cache[key] = { width, height, palette }
  }
  if (figure && !cache[key].coverage)
    cache[key].coverage = await colorCoverage(thumb, cache[key].palette)
  const url = (value) => (/^https?:\/\//i.test(value || '') ? value : '')
  const { width, height, palette } = cache[key]
  entries.push({
    id: kind + '-' + name,
    kind,
    title: (data.title || data.name).trim(),
    authors: data.authors?.join(', ') || '',
    venue: (data.conference || '').trim().replace(/^arxiv$/i, 'arXiv'),
    year: String(data.year || ''),
    license: (data.license || '').trim(),
    tags: (data.tags || []).map((t) => String(t).trim()).filter(Boolean),
    link: url(data.link || data.paper),
    key,
    width,
    height,
    added: data.addedAt || dates[source] || 0,
    image,
    code: url(data.code),
    project: url(data.project),
    cite: data.bibtex || '',
    abstract: body?.trim() || '',
    palette,
    coverage: cache[key].coverage,
    digest,
  })
}

await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (files.length) await prepare(files.shift())
  }),
)
entries.sort((a, b) => b.added - a.added || b.year.localeCompare(a.year) || a.id.localeCompare(b.id))
if (new Set(entries.map((e) => e.id)).size !== entries.length) throw Error('Duplicate gallery IDs')
fs.writeFileSync('.gallery/derivatives.json', JSON.stringify(cache))
fs.writeFileSync('.gallery/catalog.json', JSON.stringify(entries))
fs.writeFileSync(
  output + '/index.json',
  JSON.stringify(entries.map(({ image, code, project, cite, abstract, digest, ...summary }) => summary)),
)
fs.writeFileSync(
  output + '/abstracts.json',
  JSON.stringify(entries.filter((e) => e.abstract).map((e) => [e.id, e.abstract])),
)
// The directory and the print deck share one small WebP per member.
const portraits = {}
for (const file of fs.readdirSync('public/members').filter((name) => name.endsWith('.jpg'))) {
  const photo = await sharp(path.join('public/members', file))
    .rotate()
    .resize(480, 480, { withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer()
  const key = hash(photo).slice(0, 20)
  fs.writeFileSync(path.join(output, key + '.webp'), photo)
  portraits[path.basename(file, '.jpg')] = { key, palette: (await getSwatches(photo)).slice(0, 5) }
}
fs.writeFileSync('.gallery/portraits.json', JSON.stringify(portraits))
await sharp('public/logo.png')
  .resize(88, 88)
  .webp()
  .toFile(output + '/mark.webp')
console.log('Prepared ' + entries.length + ' entries')
