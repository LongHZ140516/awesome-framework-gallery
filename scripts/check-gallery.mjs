import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const dist = path.resolve('dist')
const read = (relative) => fs.readFileSync(path.join(dist, relative), 'utf8')
const entries = JSON.parse(read('media/index.json'))
const entryPalette = (item) =>
  Array.isArray(item.palette) &&
  item.palette.length > 0 &&
  item.coverage?.length === item.palette.length &&
  item.coverage.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000) &&
  item.palette.every((hex) => /^#[0-9a-f]{6}$/i.test(hex))
const paths = fs.readdirSync(dist, { recursive: true }).filter((file) => file.endsWith('.html'))
const links = new Set()
assert(entries.length > 0)
assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length)
for (const item of entries) {
  for (const suffix of ['.webp', '-large.webp']) {
    assert(fs.existsSync(path.join(dist, 'media', item.key + suffix)), item.id)
  }
  if (!['pipeline', 'header'].includes(item.kind)) continue
  assert(entryPalette(item), 'Missing palette for ' + item.id)
  const page = 'images/' + item.id + '/index.html'
  assert(paths.includes(page), 'Missing figure route ' + page)
  assert(read(page).includes(item.key), 'Missing image for ' + item.id)
  assert(!('email' in item), 'Private metadata in index')
}
const terms = read('about/terms/index.html')
for (const id of ['purpose', 'copyright', 'indexing', 'takedown', 'abuse', 'liability']) {
  assert(
    terms.includes('id="' + id + '"') && terms.includes('href="#' + id + '"'),
    'Missing terms anchor ' + id,
  )
}
assert(terms.includes('within 24 hours') && terms.includes('January 2026'), 'Missing terms notice')
for (const topic of ['takedown', 'abuse']) {
  assert(terms.includes('/about/contact/?topic=' + topic), 'Missing contact route for ' + topic)
}
const team = read('about/team/index.html')
const portraits = JSON.parse(fs.readFileSync('.gallery/portraits.json', 'utf8'))
assert(Object.keys(portraits).length > 0, 'Missing team portraits')
for (const [name, portrait] of Object.entries(portraits)) {
  assert(
    team.includes('/media/' + portrait.key + '.webp') && portrait.palette.length > 0,
    'Missing team print for ' + name,
  )
}
assert(
  team.includes('https://github.com/') && team.includes('https://scholar.google.com/'),
  'Missing team links',
)
const contact = read('about/contact/index.html')
assert(
  contact.includes('mailto:papergallery@163.com?subject=') && contact.includes('<textarea'),
  'Missing email draft',
)
assert(contact.includes('href="/PaperGallery/submit/"'), 'Missing submission link')
assert(/<textarea\b[^>]*\bdisabled\b/.test(contact), 'Contact draft editable before hydration')
const submit = read('submit/index.html')
const localReview = fs.existsSync(path.join(dist, 'review/index.html'))
if (process.env.GITHUB_ACTIONS === 'true') assert(!localReview, 'The review inbox must stay local')
if (process.env.PG_LOCAL_REVIEW === '1') assert(localReview, 'Missing local review inbox')
if (localReview) {
  for (const field of ['kind', 'title', 'authors', 'year', 'venue', 'paper', 'tags']) {
    assert(submit.includes('name="' + field + '"'), 'Missing submission field ' + field)
  }
  assert(
    submit.includes('class="upload-target"') && submit.includes('class="submit-progress"'),
    'Missing submission preview flow',
  )
  const review = read('review/index.html')
  assert(
    review.includes('noindex') && review.includes('class="wrap about-page workbench review-desk"'),
    'Missing private inbox',
  )
  assert(
    !review.includes('pg_session=') && !review.includes('api/image/'),
    'Private review data in static page',
  )
} else {
  assert(
    !fs.readdirSync(path.join(dist, '_astro')).some((file) => /^(Submit|Review)\..*\.js$/.test(file)),
    'Local review script in public build',
  )
  assert(
    submit.includes('class="mail-submission"') && submit.includes('mailto:papergallery@163.com'),
    'Missing static submission path',
  )
  assert(
    !submit.includes('type="file"') && !submit.includes('name="license"'),
    'Local upload form in Pages build',
  )
  assert(!read('index.html').includes('href="/PaperGallery/review/"'), 'Private inbox linked from Pages')
  for (const field of ['paper', 'figure', 'note']) {
    const tag = submit.match(new RegExp('<(?:input|textarea)\\b[^>]*name="' + field + '"[^>]*>'))?.[0]
    assert(tag && /\bdisabled\b/.test(tag), 'Submission editable before hydration: ' + field)
  }
  assert(/<button\b[^>]*type="submit"[^>]*\bdisabled\b/.test(submit), 'Native submission enabled')
}
const home = read('index.html')
assert(
  home.includes('class="cover-spread"') &&
    home.includes('class="print-wall"') &&
    home.includes('class="color-row"'),
  'Missing interactive cover',
)
assert.equal((home.match(/class="print-sheet"/g) || []).length, 8, 'Missing featured prints')
assert(
  home.includes('class="compare-toggle') || home.includes('class="soft compare-toggle"'),
  'Missing compare control',
)
assert(home.includes('class="venue"'), 'Missing venue markings')
assert(
  home.includes('class="icon open-film"') && home.includes('Find similar colors'),
  'Missing slideshow or color navigation',
)
assert(!home.includes('pg_session='), 'Session data in home page')
for (const file of paths) {
  const html = read(file)
  for (const [, link] of html.matchAll(/(?:href|src)="(\/[^"]+)"/g)) links.add(link.split(/[?#]/)[0])
}
for (const link of links) {
  assert(link.startsWith('/PaperGallery/'), 'Wrong base ' + link)
  assert(fs.existsSync(path.join(dist, decodeURIComponent(link.slice(14)))), 'Broken link ' + link)
}
for (const page of ['index.html', 'images/pipeline/index.html']) {
  const html = read(page)
  assert(Buffer.byteLength(html) < 100_000, page + ' exceeds HTML budget')
  assert(!html.includes('/logo.png'), 'Full-size logo on ' + page)
  assert(!html.includes('data-abstract='), 'Inline abstract index on ' + page)
}
assert(!fs.existsSync(path.join(dist, '.local-review')))
console.log(
  'Verified',
  entries.length,
  'entries,',
  paths.length,
  'pages and',
  links.size,
  'internal paths',
)
