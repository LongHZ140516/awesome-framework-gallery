export const base = import.meta.env.BASE_URL.replace(/\/$/, '')
export const kinds = {
  header: ['Header figures', '论文头图'],
  pipeline: ['Pipelines', '方法流程图'],
  examples: ['Project pages', '项目主页'],
  templates: ['Templates', '网页模板'],
  color: ['Color tools', '配色工具'],
  icon: ['Icon libraries', '图标资源'],
  repository: ['Repositories', '开源仓库'],
} satisfies Record<string, [string, string]>
export type Kind = keyof typeof kinds
export type Scope = Kind | 'home' | 'saved'
export type Item = {
  id: string
  kind: Kind
  title: string
  tags: string[]
  authors: string
  year: string
  venue: string
  license: string
  key: string
  width: number
  height: number
  link: string
  palette: string[]
  coverage?: number[]
  added: number
}
export type Paper = Item & {
  image: string
  abstract: string
  project: string
  code: string
  cite: string
}
export const isFigure = (item: Item) => item.kind === 'header' || item.kind === 'pipeline'
export const picture = (item: Item, big = false) =>
  base + '/media/' + item.key + (big ? '-large' : '') + '.webp'
export const detail = (item: Item) => base + '/images/' + encodeURIComponent(item.id) + '/'
export const destination = (item: Item) =>
  isFigure(item) ? detail(item) : item.link || picture(item, true)
export const summary = (item: Item) => [item.venue, item.year].filter(Boolean).join(' ')
export const shortTitle = (item: Item) =>
  item.title.split(/:\s/)[0].length <= 40 ? item.title.split(/:\s/)[0] : item.title
export const queryMatch = (item: Item, query: string, extra = '') => {
  if (!query.trim()) return true
  const text = [
    item.title,
    item.authors,
    item.year,
    item.venue,
    item.license,
    ...item.tags,
    ...kinds[item.kind],
    extra,
  ]
    .join(' ')
    .toLowerCase()
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => text.includes(word))
}
export const curated = [
  'header-Huang_MajutsuCity_2025',
  'pipeline-Chen_AerialMind_2026',
  'header-Jiang_HiFi4G_2024',
  'header-Wang_PartUV_2025',
  'header-Wu_Direct3DS2_2025',
  'pipeline-Bian_DynamicCity_2025',
  'header-Yawar_ShapeR_2026',
  'pipeline-Ren_XCube_2024',
  'pipeline-Lai_LATTICE_2025',
  'header-Ze_TWIST2_2025',
  'pipeline-Tian_EgoR1_2025',
  'header-Zhang_SkinTokens_2026',
]
export function picks(items: Item[]) {
  return [...items].sort((a, b) => (curated.indexOf(a.id) + 1 || 99) - (curated.indexOf(b.id) + 1 || 99))
}
export const category = (item: Item) =>
  isFigure(item) ? item.kind : ['examples', 'templates'].includes(item.kind) ? 'projects' : 'tools'
let catalog: Promise<Item[]> | null = null
export function loadIndex(): Promise<Item[]> {
  return (catalog ??= fetch(base + '/media/index.json')
    .then((r) => {
      if (!r.ok) throw Error('Index unavailable')
      return r.json() as Promise<Item[]>
    })
    .catch((error) => {
      catalog = null
      throw error
    }))
}
