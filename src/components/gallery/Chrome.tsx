import { bindHints } from './hints'
import { Metadata } from './Venue'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  ArrowRight,
  Bookmark,
  ChevronDown,
  Command,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  X,
  Github,
  Image,
  Workflow,
  PanelsTopLeft,
  LayoutTemplate,
  Palette,
  Shapes,
  FolderGit2,
  Users,
  Mail,
  FileText,
  type LucideIcon,
} from 'lucide-react'
import { base, destination, isFigure, loadIndex, queryMatch, type Item } from '../../lib/gallery'
import { Modal, Thumb, store, useLang, useSaved, useSetting } from './shared'

const icons: Record<string, LucideIcon> = {
  'images/header': Image,
  'images/pipeline': Workflow,
  'project/examples': PanelsTopLeft,
  'project/templates': LayoutTemplate,
  'tools/colors': Palette,
  'tools/icons': Shapes,
  'tools/repository': FolderGit2,
  'about/team': Users,
  'about/contact': Mail,
  'about/terms': FileText,
}
function LinkIcon({ path }: { path: string }) {
  const Icon = icons[path]
  return <Icon size={16} />
}
const descriptions: Record<string, [string, string]> = {
  'images/header': ['Opening visuals from papers', '展示研究亮点的首图'],
  'images/pipeline': ['Methods and model diagrams', '研究方法与模型架构图'],
  'project/examples': ['Published research sites', '已发布的科研项目网站'],
  'project/templates': ['Layouts for your own site', '搭建个人与项目网站'],
  'tools/colors': ['Palettes and color schemes', '配色方案与色彩工具'],
  'tools/icons': ['Symbols for figures and slides', '插图与演示用图标'],
  'tools/repository': ['Open-source design tools', '开源绘图与设计工具'],
  'about/team': ['Meet the curators', '认识图库维护者'],
  'about/contact': ['Feedback and requests', '反馈、建议与版权联系'],
  'about/terms': ['Usage and copyright', '使用规则与版权声明'],
}
const groups = [
  {
    en: 'Images',
    zh: '插图',
    links: [
      ['Header figures', '论文头图', 'images/header'],
      ['Pipelines', '方法流程图', 'images/pipeline'],
    ],
  },
  {
    en: 'Project Page',
    zh: '项目主页',
    links: [
      ['Examples', '精选案例', 'project/examples'],
      ['Templates', '网页模板', 'project/templates'],
    ],
  },
  {
    en: 'Tools',
    zh: '工具',
    links: [
      ['Color tools', '配色工具', 'tools/colors'],
      ['Icon libraries', '图标资源', 'tools/icons'],
      ['Repositories', '开源仓库', 'tools/repository'],
    ],
  },
  {
    en: 'About',
    zh: '关于',
    links: [
      ['Team', '团队', 'about/team'],
      ['Contact', '联系', 'about/contact'],
      ['Terms', '使用条款', 'about/terms'],
    ],
  },
]
function SearchDialog({ close }: { close: () => void }) {
  const t = useLang()
  const [term, setTerm] = useState('')
  const [index, setIndex] = useState<Item[]>([])
  const [failed, setFailed] = useState(false)
  const [limit, setLimit] = useState(8)
  useEffect(() => {
    loadIndex()
      .then(setIndex)
      .catch(() => setFailed(true))
  }, [])
  const results = index.filter((i) => queryMatch(i, term))
  return (
    <Modal wide="site-search" name={t('Search Paper Gallery', '搜索全站')} onClose={close}>
      <form
        className="field find"
        onSubmit={(e) => {
          e.preventDefault()
          if (results[0]) location.href = destination(results[0])
        }}
      >
        <Search size={18} />
        <input
          data-focus
          type="search"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value)
            setLimit(8)
          }}
          placeholder={t('Title, author, tag or conference', '标题、作者、标签或会议')}
          aria-label={t('Search', '搜索')}
        />
      </form>
      <p className="sub" role="status">
        {failed
          ? t('Unable to load the index. Reopen to retry.', '索引加载失败，请重新打开重试。')
          : !index.length
            ? t('Loading…', '加载中…')
            : term
              ? results.length + t(' results', ' 条结果')
              : t('Recently added', '最新收录')}
      </p>
      <div className="search-results" key={term}>
        {!results.length && !!index.length && (
          <div className="search-empty">
            <Search size={25} />
            {t('Try another author, title or keyword.', '试试其他作者、标题或关键词。')}
          </div>
        )}
        {results.slice(0, limit).map((i) => (
          <a
            href={destination(i)}
            className="match"
            key={i.id}
            target={isFigure(i) ? undefined : '_blank'}
            rel="noreferrer"
          >
            <Thumb item={i} />
            <span>
              <b>{i.title}</b>
              <Metadata item={i} />
            </span>
            <ArrowUpRight size={16} />
          </a>
        ))}
        {limit < results.length && (
          <button className="soft" onClick={() => setLimit(limit + 12)}>
            {t('More results', '更多结果')}
          </button>
        )}
      </div>
    </Modal>
  )
}
export function Header({ path }: { path: string }) {
  useEffect(bindHints, [])
  const t = useLang(),
    locale = useSetting('language'),
    theme = useSetting('theme')
  const saved = Object.keys(useSaved()).length
  const [menu, setMenu] = useState(-1),
    [search, setSearch] = useState(false),
    [mobile, setMobile] = useState(false)
  const holder = useRef<HTMLElement>(null)
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const d = theme ? theme === 'dark' : media.matches
      document.documentElement.classList.toggle('dark', d)
      setDark(d)
    }
    apply()
    media.addEventListener('change', apply)
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en'
    return () => media.removeEventListener('change', apply)
  }, [theme, locale])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        const expanded = holder.current?.querySelector<HTMLButtonElement>(
          '.nav-group > button[aria-expanded=true]',
        )
        if (expanded) {
          expanded.focus()
          setMenu(-1)
          return
        }
        holder.current?.querySelector<HTMLButtonElement>('button.mobile[aria-expanded=true]')?.focus()
        setMenu(-1)
        setMobile(false)
        setSearch(false)
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!document.querySelector('dialog[open]')) setSearch(true)
      }
    }
    function outside(e: Event) {
      const target = e.target as Element
      if (!target.closest?.('.nav-group')) setMenu(-1)
      if (
        !holder.current?.contains(e.target as Node) ||
        target.closest?.('.right button:not(.mobile)')
      ) {
        setMenu(-1)
        setMobile(false)
      }
    }
    const openSearch = () => setSearch(true)
    window.addEventListener('pg-search', openSearch)
    document.addEventListener('keydown', key)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      window.removeEventListener('pg-search', openSearch)
      document.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [])
  return (
    <>
      <header className="top" ref={holder}>
        <div className="wrap nav-bar">
          <a className="brand" href={base + '/'}>
            <img src={base + '/media/mark.webp'} alt="" width="34" height="34" />
            Paper Gallery
          </a>
          <nav
            id="site-nav"
            className={mobile ? 'open' : ''}
            aria-label={t('Main navigation', '主导航')}
          >
            <a className="mobile" href={base + '/'}>
              {t('Home', '首页')}
            </a>
            {groups.map(({ en, zh, links }, j) => (
              <div
                key={en}
                className="nav-group"
                data-current={links.some(
                  ([, , url]) =>
                    path.startsWith(base + '/' + url + '/') || path.startsWith(base + '/' + url + '-'),
                )}
                onKeyDown={(e) => {
                  if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
                  e.stopPropagation()
                  const group = e.currentTarget
                  e.preventDefault()
                  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    const next = (j + (e.key === 'ArrowLeft' ? -1 : 1) + groups.length) % groups.length
                    group.parentElement
                      ?.querySelectorAll<HTMLButtonElement>('.nav-group > button')
                      [next]?.focus()
                    if (menu >= 0) setMenu(next)
                    return
                  }
                  const choices = Array.from(group.querySelectorAll('a'))
                  const source = choices.indexOf(document.activeElement as HTMLAnchorElement)
                  const up = e.key === 'ArrowUp'
                  const next =
                    source < 0
                      ? up
                        ? choices.length - 1
                        : 0
                      : (source + (up ? -1 : 1) + choices.length) % choices.length
                  setMenu(j)
                  requestAnimationFrame(() => choices[next].focus())
                }}
                onBlur={(e) => {
                  if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node))
                    setMenu((value) => (value === j ? -1 : value))
                }}
              >
                <button
                  aria-controls={'nav-drop-' + j}
                  onClick={() => setMenu((m) => (m === j ? -1 : j))}
                  aria-expanded={menu === j}
                >
                  {t(en, zh)}
                  <ChevronDown size={14} />
                </button>
                <div id={'nav-drop-' + j} className={'drop ' + (j === menu ? 'shown' : '')}>
                  {links.map(([a, b, url]) => (
                    <a
                      key={url}
                      href={base + '/' + url + '/'}
                      aria-current={path === base + '/' + url + '/' ? 'page' : undefined}
                    >
                      <span className="nav-art">
                        <LinkIcon path={url} />
                      </span>
                      <span>
                        <b>{t(a, b)}</b>
                        <small>{t(...descriptions[url])}</small>
                      </span>
                      <ArrowRight className="nav-arrow" size={15} />
                    </a>
                  ))}
                </div>
              </div>
            ))}
            <a
              href="https://github.com/LongHZ140516/PaperGallery"
              target="_blank"
              rel="noreferrer"
              className="mobile"
            >
              GitHub <ArrowUpRight size={14} />
            </a>
          </nav>
          <div className="right">
            <button
              className="search-trigger"
              onClick={() => setSearch(true)}
              aria-label={t('Search', '搜索')}
            >
              <Search size={17} />
              <span>{t('Search', '搜索')}</span>
              <kbd>
                <Command size={11} />K
              </kbd>
            </button>
            <a
              className="icon saved-icon"
              href={base + '/saved/'}
              data-tip={t('Saved', '收藏夹')}
              aria-label={t('Saved', '收藏夹')}
            >
              <Bookmark size={19} />
              {saved > 0 && <small>{saved}</small>}
            </a>
            <button
              className="icon locale"
              aria-label={t('切换中文', 'English')}
              onClick={() => store('language', locale === 'zh' ? 'en' : 'zh')}
            >
              {t('中', 'EN')}
            </button>
            <button
              className="icon"
              aria-label={t('Toggle theme', '切换主题')}
              onClick={() => store('theme', dark ? 'light' : 'dark')}
            >
              {dark ? <Sun size={19} /> : <Moon size={18} />}
            </button>
            <a className="primary" href={base + '/submit/'} aria-label={t('Submit', '投稿')}>
              <Plus size={16} />
              <span>{t('Submit', '投稿')}</span>
            </a>
            <button
              className="icon mobile"
              aria-label={t('Menu', '菜单')}
              aria-expanded={mobile}
              aria-controls="site-nav"
              onClick={() => {
                setMobile(!mobile)
                setMenu(-1)
              }}
            >
              {mobile ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>
      {search && <SearchDialog close={() => setSearch(false)} />}
    </>
  )
}
export function Footer({ localReview }: { localReview: boolean }) {
  const t = useLang()
  return (
    <footer>
      <div className="wrap">
        <div>
          <a className="brand" href={base + '/'}>
            Paper Gallery
          </a>
          <p>
            {t(
              'A curated library of research figures, project pages and design tools.',
              '探索论文插图、项目主页和科研设计工具。',
            )}
          </p>
        </div>
        <div className="foot-links">
          <a href={base + '/about/team/'}>{t('Team', '团队')}</a>
          <a href={base + '/about/contact/'}>{t('Contact', '联系')}</a>
          <a href={base + '/about/terms/'}>{t('Terms', '使用条款')}</a>
          {localReview && <a href={base + '/review/'}>{t('Review', '审核')}</a>}
          <a href="https://github.com/LongHZ140516/PaperGallery" rel="noreferrer" target="_blank">
            <Github size={16} /> GitHub
          </a>
        </div>
      </div>
    </footer>
  )
}
