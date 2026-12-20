import Choice from './Choice'
import { Metadata, Venue, VenueLabel } from './Venue'
import { ColorRow } from './ColorRow'
import QuickLook from './QuickLook'
import { colorMatches, validColor } from '../../lib/colors'
import { useState, useEffect, useMemo, useRef } from 'react'
import {
  CalendarDays,
  Landmark,
  Tags,
  ShieldCheck,
  ArrowDownWideNarrow,
  Folder,
  ArrowUpRight,
  ArrowDown,
  Search,
  Shuffle,
  GalleryHorizontal,
  LayoutGrid,
  Columns3,
  SlidersHorizontal,
  FolderPlus,
  Columns2,
  Check,
  X,
  Grid3X3,
  Images,
  Workflow,
  PanelsTopLeft,
  BookOpen,
  PenTool,
  Expand,
  Copy as CopyIcon,
} from 'lucide-react'
import {
  base,
  kinds,
  isFigure,
  destination,
  detail,
  loadIndex,
  queryMatch,
  shortTitle,
  category,
  picks,
  type Item,
  type Scope,
} from '../../lib/gallery'
import { Thumb, Modal, Copy, Save, setSaved, useLang, useSaved, read, store, toast } from './shared'

const filters = {
  color: '',
  q: '',
  kind: '',
  year: '',
  venue: '',
  tag: '',
  rights: '',
  sort: '',
  folder: '',
}
const tabIcons = [BookOpen, Images, Workflow, PanelsTopLeft, PenTool]
function CategoryIcon({ index }: { index: number }) {
  const Icon = tabIcons[index]
  return <Icon size={16} />
}
const tabs = [
  ['', 'All', '全部'],
  ['header', 'Headers', '头图'],
  ['pipeline', 'Pipelines', '流程图'],
  ['projects', 'Projects', '项目主页'],
  ['tools', 'Tools', '工具'],
]
const unique = (values: string[]) =>
  [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b))
type Condition = typeof filters
type Layout = 'grid' | 'columns' | 'dense'

function FolderDialog({ item, close }: { item: Item; close: () => void }) {
  const t = useLang(),
    saved = useSaved()
  const [chosen, setChosen] = useState(saved[item.id] || [])
  const [name, setName] = useState('')
  return (
    <Modal name={t('Organize saved item', '整理收藏')} onClose={close}>
      <p>{item.title}</p>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          setSaved(item.id, unique([...chosen, name.trim()]))
          close()
        }}
      >
        {unique(Object.values(saved).flat()).map((folder) => (
          <label key={folder} className="row">
            <input
              type="checkbox"
              checked={chosen.includes(folder)}
              onChange={(e) =>
                setChosen(e.target.checked ? [...chosen, folder] : chosen.filter((x) => x !== folder))
              }
            />
            {folder}
          </label>
        ))}
        <label>
          {t('New collection', '新建合集')}
          <input
            className="field"
            maxLength={48}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <button className="primary">{t('Save changes', '保存更改')}</button>
      </form>
    </Modal>
  )
}
export default function Gallery({
  scope,
  initial,
  count,
}: {
  scope: Scope
  initial: Item[]
  count: number
}) {
  const t = useLang(),
    saved = useSaved(),
    home = scope === 'home',
    library = scope === 'saved'
  const [items, setItems] = useState<Item[] | null>(null)
  const [failed, fail] = useState(false)
  const [condition, set] = useState(filters),
    [more, setMore] = useState(false)
  const [layout, display] = useState<Layout>('grid')
  const [limit, show] = useState(12),
    [folder, organize] = useState<Item | null>(null)
  const [select, selectMode] = useState(false),
    [pair, choose] = useState<Item[]>([]),
    [compare, open] = useState(false)
  const [abstracts, extra] = useState<Map<string, string>>(new Map())
  const [preview, inspect] = useState<Item | null>(null)
  const here = useRef<HTMLElement>(null)
  const key = 'pg.back.' + scope
  const ready = useRef(false)
  const [restored, restore] = useState(false)
  function fetchItems() {
    fail(false)
    loadIndex()
      .then((data) => setItems(home || library ? data : data.filter((i) => i.kind === scope)))
      .catch(() => fail(true))
  }
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const next = { ...filters }
    for (const k of Object.keys(filters) as (keyof Condition)[]) next[k] = params.get(k) || ''
    next.color = validColor('#' + next.color) ? '#' + next.color.toLowerCase() : ''
    const last = JSON.parse(sessionStorage.getItem(key) || 'null')
    sessionStorage.removeItem(key)
    setMore(!!(next.year || next.venue || next.tag || next.rights || next.q || next.sort))
    if (last?.url === location.href) {
      show(last.limit)
      here.current!.dataset.restore = last.y
    }
    set(next)
    display((read('layout') || 'grid') as Layout)
    fetchItems()
    restore(true)
  }, [])
  useEffect(() => {
    if (!items || ready.current) return
    ready.current = true
    const y = here.current?.dataset.restore
    if (y) requestAnimationFrame(() => window.scrollTo(0, Number(y)))
  }, [items])
  useEffect(() => {
    if (!restored) return
    const url = new URL(location.href)
    for (const [k, v] of Object.entries(condition)) {
      if (v) url.searchParams.set(k, k === 'color' ? v.slice(1) : v)
      else url.searchParams.delete(k)
    }
    history.replaceState(history.state, '', url)
  }, [condition, restored])
  useEffect(() => {
    if (!condition.q || abstracts.size) return
    const timer = setTimeout(
      () =>
        fetch(base + '/media/abstracts.json')
          .then((r) => r.json())
          .then((data) => extra(new Map(data)))
          .catch(() => {}),
      300,
    )
    return () => clearTimeout(timer)
  }, [condition.q, abstracts])
  const source = items || initial
  const pool = library ? source.filter((i) => !!saved[i.id]) : source
  const { q, year, venue, kind, tag, rights, sort, color } = condition
  const matched = useMemo(() => (color ? colorMatches(source, color) : null), [source, color])
  const filtered = pool.filter(
    (i) =>
      (!matched || matched.has(i.id)) &&
      (!kind || category(i) === kind) &&
      (!year || i.year === year) &&
      (!venue || i.venue === venue) &&
      (!tag || i.tags.includes(tag)) &&
      (!rights ||
        (rights === 'known'
          ? !!i.license
          : rights === 'unknown'
            ? isFigure(i) && !i.license
            : i.license === rights)) &&
      (!library || !condition.folder || saved[i.id]?.includes(condition.folder)) &&
      queryMatch(i, q, abstracts.get(i.id)),
  )
  const list =
    sort === 'title'
      ? filtered.sort((a, b) => a.title.localeCompare(b.title))
      : sort === 'year'
        ? filtered.sort((a, b) => b.year.localeCompare(a.year))
        : matched && !sort
          ? filtered.sort((a, b) => matched.get(a.id)!.distance - matched.get(b.id)!.distance)
          : home && !sort
            ? picks(filtered)
            : filtered
  const change = (patch: Partial<Condition>) => {
    if (here.current && here.current.getBoundingClientRect().top < 0) here.current.scrollIntoView()
    show(12)
    set((prev) => ({ ...prev, ...patch }))
  }
  const pickColor = (v: string) => {
    const top = here.current?.getBoundingClientRect().top ?? 0
    change({ color: v, sort: '' })
    if (home && top < 100) requestAnimationFrame(() => here.current?.scrollIntoView({ block: 'start' }))
  }
  useEffect(() => {
    if (!home) return
    const explore = (event: Event) => {
      const hex = (event as CustomEvent<string>).detail
      if (!validColor(hex)) return
      event.preventDefault()
      set({ ...filters, color: hex })
      show(12)
      setMore(false)
      selectMode(false)
      choose([])
      requestAnimationFrame(() =>
        here.current?.scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        }),
      )
    }
    window.addEventListener('pg-color', explore)
    return () => window.removeEventListener('pg-color', explore)
  }, [home])
  const filterVenue = (v: string) => {
    setMore(venue !== v || Boolean(year || tag || q || rights || sort))
    change({ venue: venue === v ? '' : v })
  }
  const savePosition = (item: Item) => {
    if (isFigure(item)) {
      sessionStorage.setItem(key, JSON.stringify({ url: location.href, y: window.scrollY, limit }))
      sessionStorage.setItem('pg.sequence', JSON.stringify(list.filter(isFigure).map((i) => i.id)))
    }
  }
  const random = () => {
    const i = list[Math.floor(Math.random() * list.length)]
    if (i) {
      savePosition(i)
      location.href = destination(i)
    }
  }
  const selectedCount = Object.values(condition).filter(Boolean).length
  const showCount = items ? list.length : count
  const defaults: Partial<Record<keyof Condition, string>> = {
    year: t('All years', '全部年份'),
    venue: t('All venues', '全部来源'),
    tag: t('All topics', '全部主题'),
    rights: t('All licenses', '全部许可'),
  }
  const icons = {
    year: CalendarDays,
    venue: Landmark,
    tag: Tags,
    rights: ShieldCheck,
    sort: ArrowDownWideNarrow,
    folder: Folder,
  }
  const field = (k: keyof typeof icons, name: string, options: (string | string[])[]) => (
    <Choice
      label={name}
      value={condition[k]}
      icon={icons[k]}
      options={[['', name], ...options.map((v) => (Array.isArray(v) ? v : [v, v]))]}
      render={(key, text) =>
        !key ? defaults[k] || text : k === 'venue' ? <VenueLabel venue={key} /> : text
      }
      onChange={(v) => change({ [k]: v })}
    />
  )
  return (
    <section ref={here} className={'gallery ' + (home ? 'home' : 'inside')} id="bento-grid">
      {!home && (
        <div className="page-heading">
          <h1>
            {scope === 'saved' ? t('Saved', '我的收藏') : t(...kinds[scope])} <small>{showCount}</small>
          </h1>
          {library && (
            <p>{t('Collections are saved in this browser.', '收藏和合集保存在当前浏览器中。')}</p>
          )}
        </div>
      )}
      <div className="toolbar">
        <div className="spread toolrow">
          {home || library ? (
            <div className="category">
              {tabs.map(([id, en, cn], idx) => (
                <button
                  key={id}
                  aria-pressed={kind === id}
                  onClick={() => {
                    const web = ['projects', 'tools'].includes(id)
                    if (web) {
                      selectMode(false)
                      choose([])
                    }
                    change({
                      kind: id,
                      venue: '',
                      year: '',
                      tag: '',
                      rights: '',
                      color: web ? '' : color,
                    })
                  }}
                >
                  <CategoryIcon index={idx} />
                  {t(en, cn)}
                </button>
              ))}
            </div>
          ) : (
            <label className="field find">
              <Search size={18} />
              <input
                type="search"
                aria-label={t('Search this collection', '搜索本分类')}
                value={q}
                onChange={(e) => change({ q: e.target.value })}
                placeholder={t('Search this collection', '搜索本分类')}
              />
            </label>
          )}
          <div className="row actions">
            {!select && (
              <button
                type="button"
                className="icon open-film"
                aria-label={t('Browse as slides', '幻灯浏览')}
                disabled={!list.length}
                onClick={() => inspect(list[0])}
              >
                <GalleryHorizontal size={18} />
              </button>
            )}
            <button
              className="icon random"
              aria-label={t('Surprise me', '随机探索')}
              data-tip={t('Surprise me', '随机探索')}
              disabled={!list.length}
              onClick={random}
            >
              <Shuffle size={18} />
            </button>
            {((pool.some(isFigure) && !['projects', 'tools'].includes(kind)) || select) && (
              <button
                className="soft compare-toggle"
                aria-label={t('Compare', '对比')}
                data-tip={t('Compare two figures', '对比两幅插图')}
                aria-pressed={select}
                onClick={() => {
                  selectMode(!select)
                  choose([])
                }}
              >
                <Columns2 size={16} />
                <span>{t('Compare', '对比')}</span>
              </button>
            )}
            <button className="soft" aria-expanded={more} onClick={() => setMore(!more)}>
              <SlidersHorizontal size={16} />
              {t('Filters', '筛选')}
              {selectedCount - (kind ? 1 : 0) > 0 ? ' · ' + (selectedCount - (kind ? 1 : 0)) : ''}
            </button>
            <div className="views">
              {(
                [
                  ['grid', LayoutGrid, t('Grid', '网格')],
                  ['columns', Columns3, t('Masonry', '瀑布流')],
                  ['dense', Grid3X3, t('Compact', '紧凑')],
                ] as const
              ).map(([id, Icon, name]) => (
                <button
                  key={id}
                  className="icon"
                  aria-label={name}
                  data-tip={name}
                  aria-pressed={layout === id}
                  onClick={() => {
                    display(id)
                    store('layout', id)
                  }}
                >
                  <Icon size={17} />
                </button>
              ))}
            </div>
          </div>
        </div>
        {color && (
          <div className="color-status">
            <button
              className="soft"
              aria-label={t('Clear color', '清除颜色')}
              onClick={() => pickColor('')}
            >
              <i style={{ background: color }} />
              {color.toUpperCase()}
              <X size={14} />
            </button>
            <ColorRow value={color} onPick={pickColor} />
            <span className="sub" aria-live="polite">
              {showCount} {t('matching figures', '幅相近配色的插图')}
            </span>
          </div>
        )}
        {more && (
          <div className="filterbox">
            {(home || library) && (
              <label className="field find">
                <Search size={16} />
                <input
                  type="search"
                  aria-label={t('Search', '搜索')}
                  value={q}
                  onChange={(e) => change({ q: e.target.value })}
                  placeholder={t('Search this collection', '搜索本分类')}
                />
              </label>
            )}
            {pool.some((i) => i.year) &&
              field('year', t('Year', '年份'), unique(pool.map((i) => i.year)).reverse())}
            {pool.some((i) => i.venue) &&
              field('venue', t('Venue', '会议 / 来源'), unique(pool.map((i) => i.venue)))}
            {pool.some((i) => i.tags.length) &&
              field('tag', t('Topic', '主题'), unique(pool.flatMap((i) => i.tags)))}
            {pool.some(isFigure) &&
              field('rights', t('License', '授权'), [
                ['known', t('License listed', '已标明许可')],
                ['unknown', t('Unspecified', '未注明')],
                ...unique(pool.map((i) => i.license)),
              ])}
            {pool.some(isFigure) && !color && !['projects', 'tools'].includes(kind) && (
              <ColorRow onPick={pickColor} />
            )}
            {field(
              'sort',
              color
                ? t('Closest color', '颜色最接近')
                : home
                  ? t('Curated', '编辑推荐')
                  : t('Recently added', '最新收录'),
              [
                ...(home || color ? [['added', t('Recently added', '最新收录')]] : []),
                ['year', t('Newest year', '年份降序')],
                ['title', t('Title A–Z', '标题顺序')],
              ],
            )}
            <button className="text-link" onClick={() => change(filters)}>
              {t('Reset', '重置')}
            </button>
            <span className="sub" aria-live="polite">
              {showCount} {t('results', '条结果')}
            </span>
          </div>
        )}
        {library && (
          <div className="row shelf">
            {field('folder', t('All collections', '全部合集'), unique(Object.values(saved).flat()))}
          </div>
        )}
        {select && (
          <div className="comparebar spread">
            <span>
              {t('Select two figures', '选取两幅插图')} · {pair.length}/2
            </span>
            <button className="primary" disabled={pair.length !== 2} onClick={() => open(true)}>
              {t('Compare figures', '并排对比')}
            </button>
            <button
              className="icon"
              aria-label={t('Cancel', '取消')}
              onClick={() => {
                selectMode(false)
                choose([])
              }}
            >
              <X size={17} />
            </button>
          </div>
        )}
      </div>
      {failed && (
        <div className="empty">
          <button className="soft" onClick={fetchItems}>
            {t('Retry loading', '重新加载')}
          </button>
        </div>
      )}
      <div className={'results ' + layout}>
        {list.slice(0, limit).map((i, n) => {
          const chosen = pair.some((v) => v.id === i.id)
          const buttons = select && isFigure(i)
          const label = shortTitle(i)
          return (
            <article className="entry" key={i.id}>
              <a
                href={destination(i)}
                target={isFigure(i) ? undefined : '_blank'}
                rel="noreferrer"
                className={chosen ? 'chosen' : ''}
                onClick={(e) => {
                  if (buttons) {
                    e.preventDefault()
                    if (!chosen && pair.length === 2)
                      return toast(t('Deselect a figure first', '请先取消一幅插图'))
                    choose(chosen ? pair.filter((v) => v.id !== i.id) : [...pair, i])
                  } else savePosition(i)
                }}
              >
                <div className={'art ' + (!isFigure(i) ? 'site' : '')}>
                  <Thumb item={i} eager={n < 4} />
                  {buttons && <span className="pick-box">{chosen && <Check size={17} />}</span>}
                </div>
                <h3 data-tip={i.title}>
                  {label}
                  {!isFigure(i) && <ArrowUpRight size={15} />}
                </h3>
              </a>
              <div className="entry-info">
                <Metadata item={i} active={venue === i.venue} filter={filterVenue} />
                {matched && (
                  <i
                    className="matched"
                    data-tip={matched.get(i.id)!.hex}
                    style={{ background: matched.get(i.id)!.hex }}
                  />
                )}
              </div>
              {!select && (
                <button
                  className="peek"
                  data-tip={t('Quick view', '快速预览')}
                  aria-label={t('Quick view ', '快速预览 ') + label}
                  onClick={() => inspect(i)}
                >
                  <Expand size={16} />
                </button>
              )}
              {items && !select && i.palette.length > 0 && (
                <div className="entry-inks">
                  {i.palette.slice(0, 5).map((hex, j) => (
                    <button
                      type="button"
                      key={j}
                      aria-label={t('Explore color ', '查找配色 ') + hex}
                      data-tip={t('Similar colors · ', '相近配色 · ') + hex}
                      onClick={() => pickColor(hex)}
                    >
                      <span style={{ backgroundColor: hex }} />
                    </button>
                  ))}
                </div>
              )}
              <div className="entry-actions">
                {library && (
                  <button
                    className="icon"
                    data-tip={t('Organize', '整理收藏')}
                    aria-label={t('Organize', '整理收藏')}
                    onClick={() => organize(i)}
                  >
                    <FolderPlus size={17} />
                  </button>
                )}
                <Save id={i.id} />
              </div>
            </article>
          )
        })}
      </div>
      {preview && (
        <QuickLook
          initial={preview}
          items={list}
          close={() => inspect(null)}
          beforeOpen={savePosition}
          onColor={pickColor}
        />
      )}
      {folder && <FolderDialog item={folder} close={() => organize(null)} />}
      {items && !list.length && (
        <div className="empty">
          <h2>
            {library && !pool.length
              ? t('Your collection is empty', '还没有收藏')
              : t('No matches found', '没有找到符合条件的资源')}
          </h2>
          {library && !pool.length ? (
            <a href={base + '/'} className="text-link">
              {t('Browse the gallery', '浏览图库')}
            </a>
          ) : (
            <button className="soft" onClick={() => change(filters)}>
              {t('Clear filters', '清空筛选')}
            </button>
          )}
        </div>
      )}
      {limit < showCount && (
        <div className="load">
          <button className="soft" onClick={() => show(limit + 16)}>
            {t('Load more', '加载更多')}
            <ArrowDown size={16} />
          </button>
          <span>
            {limit} / {showCount}
          </span>
        </div>
      )}
      {home && items && !selectedCount && (
        <div className="more-collections">
          <div className="spread">
            <h2>{t('Latest additions', '最新收录')}</h2>
            <button
              className="text-link"
              onClick={() => {
                change({ sort: 'added' })
                setMore(true)
              }}
            >
              {t('Browse latest', '查看全部')} <ArrowUpRight size={17} />
            </button>
          </div>
          <div className="results">
            {items.slice(0, 4).map((i) => (
              <article className="entry" key={i.id}>
                <a
                  href={destination(i)}
                  target={isFigure(i) ? undefined : '_blank'}
                  rel="noreferrer"
                  onClick={() => savePosition(i)}
                >
                  <div className={'art ' + (!isFigure(i) ? 'site' : '')}>
                    <Thumb item={i} />
                  </div>
                  <h3>{shortTitle(i)}</h3>
                </a>
                <Metadata item={i} filter={filterVenue} />
                <div className="entry-actions">
                  <Save id={i.id} />
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
      {compare && (
        <Modal wide="wide" name={t('Compare figures', '插图对比')} onClose={() => open(false)}>
          <div className="pair">
            {pair.map((i) => (
              <section key={i.id}>
                <a href={detail(i)} onClick={() => savePosition(i)}>
                  <Thumb item={i} big />
                  <h3>{i.title}</h3>
                  <p className="metadata">
                    <Venue item={i} /> {i.license || t('License unspecified', '许可未注明')}
                  </p>
                </a>
                <div className="row compare-tones">
                  {i.palette.map((hex, n) => (
                    <Copy key={n} text={hex}>
                      <i style={{ background: hex }} />
                    </Copy>
                  ))}
                  <Copy text={i.palette.join(', ')}>
                    <CopyIcon size={15} />
                    {t('Copy palette', '复制配色')}
                  </Copy>
                </div>
              </section>
            ))}
          </div>
        </Modal>
      )}
    </section>
  )
}
