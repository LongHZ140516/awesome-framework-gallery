import { useEffect, useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Clock3,
  CornerUpLeft,
  Expand,
  Image as ImageIcon,
  Network,
  ShieldCheck,
  Tag,
  WifiOff,
  X,
} from 'lucide-react'
import { base, isFigure, kinds, loadIndex, type Kind, type Item } from '../../lib/gallery'
import { VenueLabel } from './Venue'
import { useLang } from './shared'
import ImageZoom from './ImageZoom'

export const api = base + '/api/'
export type Metadata = {
  kind: Kind
  title: string
  authors: string
  paper: string
  venue: string
  year: string
  tags: string
  license: string
}
export type Decision = 'approved' | 'returned' | 'rejected'
export type Status = 'pending' | Decision
export type Entry = Metadata & {
  id: string
  status: Status
  collected?: boolean
  preview?: string
  figure?: number
  time: number
  email?: string
  note?: string
  page?: string
}
type Translate = ReturnType<typeof useLang>
export function emptyMetadata(): Metadata {
  return {
    kind: 'header',
    title: '',
    authors: '',
    paper: '',
    year: '',
    venue: '',
    tags: '',
    license: '',
  }
}
export function metadataOf(item: Entry): Metadata {
  const { title, kind, authors, paper, year, venue, tags, license } = item
  return { title, kind, authors, paper, year, venue, tags, license }
}
export const isPaper = (kind: Kind) => kind === 'header' || kind === 'pipeline'
export function safeUrl(text: string) {
  try {
    const url = new URL(text)
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url : null
  } catch {
    return null
  }
}
export function validate(meta: Metadata, t: Translate, includeLicense = true) {
  const errors: Partial<Record<keyof Metadata, string>> = {}
  if (!safeUrl(meta.paper))
    errors.paper = t('Use a full http or https link.', '请填写完整的 http 或 https 链接。')
  if (!meta.title.trim()) errors.title = t('Add a title.', '请填写标题。')
  if (isPaper(meta.kind) && !meta.authors.replace(/[,，\s]/g, ''))
    errors.authors = t('Add at least one author.', '请填写至少一位作者。')
  if (isPaper(meta.kind) || meta.kind === 'examples') {
    if (!meta.venue.trim()) errors.venue = t('Add the venue or platform.', '请填写会议或平台。')
    if (!/^(19|20)\d{2}$/.test(meta.year)) errors.year = t('Use 1900–2099.', '年份应为 1900 至 2099。')
  }
  if (includeLicense && !meta.license.trim())
    errors.license = t('Describe the license or permission.', '请填写许可或授权说明。')
  return errors
}
export function focusInvalid() {
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>('.workbench [aria-invalid="true"]')?.focus(),
  )
}
export async function request<T>(path: string, body?: FormData | object): Promise<T> {
  const response = await fetch(
    api + path,
    body ? { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) } : {},
  )
  const result = await response.json().catch(() => null)
  if (!response.ok || !result)
    throw Object.assign(new Error(result?.error || ''), { status: response.status })
  return result
}
export function errorMessage(error: unknown, t: Translate) {
  const { status, message } = error as { status?: number; message?: string }
  if (status === 401) return t('Sign in again with your review key.', '请使用审核密钥重新登录。')
  if (status === 429) return t('Please wait one minute and try again.', '请稍等一分钟后重试。')
  if (status === 409) {
    if (message === 'Already submitted.' || message?.includes('already in the gallery'))
      return t(
        'This image has already been submitted or published. Choose another image.',
        '图片已提交或收录，请换一张图片。',
      )
    if (message === 'Resource already exists.')
      return t('This resource is already in the gallery.', '该资源已在图库中。')
    return t(
      'The queue has changed or is busy. Refresh and try again.',
      '审核队列已变化或正在处理中，请刷新后重试。',
    )
  }
  if (status === 400 && message?.includes('static JPEG'))
    return t(
      'Use a single, still JPG, PNG or WebP up to 24 MP.',
      '请上传不超过 2400 万像素的单帧 JPG、PNG 或 WebP。',
    )
  if (status === 400) return t(message || 'Check your details.', '请检查提交的字段、格式和授权信息。')
  return t(
    'Could not complete the request. Check the local service and retry.',
    '请求未完成，请检查本地服务并重试。',
  )
}
export function StatusLabel({ status }: { status: Status }) {
  const t = useLang()
  const [Icon, label] = (
    {
      pending: [Clock3, t('Pending', '待审')],
      approved: [Check, t('Published locally', '已在本地发布')],
      returned: [CornerUpLeft, t('Changes requested', '待补充')],
      rejected: [X, t('Rejected', '已拒绝')],
    } as const
  )[status]
  return (
    <span className={'decision-state ' + status}>
      <Icon size={14} />
      {label}
    </span>
  )
}
export function Offline({ retry }: { retry: () => void }) {
  const t = useLang()
  return (
    <div className="desk-empty">
      <WifiOff size={32} />
      <h2>{t('Review service unavailable', '审核服务未连接')}</h2>
      <p>
        {t(
          'Start the local preview with npm run local, or contact the team.',
          '可用 npm run local 启动本地预览，也可以联系团队。',
        )}
      </p>
      <div className="desk-buttons">
        <button type="button" className="soft" onClick={retry}>
          {t('Retry', '重试')}
        </button>
        <a className="primary" href={base + '/about/contact/'}>
          {t('Contact the team', '联系团队')}
        </a>
      </div>
    </div>
  )
}
export function External({ url, children }: { url: string; children: ReactNode }) {
  if (!safeUrl(url)) return null
  return (
    <a className="desk-external" target="_blank" rel="noreferrer" href={url}>
      {children}
      <ArrowUpRight size={15} />
    </a>
  )
}
export function FigureView({ src, title }: { src: string; title: string }) {
  const [open, set] = useState(false)
  const t = useLang()
  return (
    <>
      <button
        type="button"
        className="desk-image"
        onClick={() => set(true)}
        aria-label={t('Enlarge preview', '放大预览')}
      >
        <img src={src} alt={title} />
        <span>
          <Expand size={17} />
        </span>
      </button>
      {open && <ImageZoom src={src} title={title} close={() => set(false)} />}
    </>
  )
}
export function Proof({
  meta,
  src,
  showLicense = true,
}: {
  meta: Metadata
  src: string
  showLicense?: boolean
}) {
  const t = useLang()
  return (
    <article className="gallery-proof">
      <FigureView src={src} title={meta.title} />
      <div className="proof-type">
        {meta.venue && <VenueLabel venue={meta.venue} />} {meta.year && <span>{meta.year}</span>}
        <span>{t(...kinds[meta.kind])}</span>
      </div>
      <h2>{meta.title}</h2>
      {meta.authors && isPaper(meta.kind) && <p>{meta.authors}</p>}
      {!!meta.tags && (
        <div className="proof-tags">
          <Tag size={14} />
          {meta.tags
            .split(/[,，]/)
            .map((v) => v.trim())
            .filter(Boolean)
            .join(' · ')}
        </div>
      )}
      {showLicense && (
        <div className="proof-license">
          <ShieldCheck size={15} />
          {meta.license || t('Permission details needed', '待补充授权说明')}
        </div>
      )}
    </article>
  )
}
export function FigureKind({ kind, change }: { kind: Kind; change: (kind: Kind) => void }) {
  const t = useLang()
  return (
    <fieldset className="kind-pick">
      <legend className="sr-only">{t('Figure type', '插图类型')}</legend>
      {(['header', 'pipeline'] as const).map((value) => {
        const Icon = value === 'header' ? ImageIcon : Network
        return (
          <label key={value}>
            <input
              className="sr-only"
              name="kind"
              type="radio"
              value={value}
              checked={kind === value}
              onChange={() => change(value)}
            />
            <Icon size={17} />
            {value === 'header' ? t('Header figure', '论文头图') : t('Pipeline', '方法流程图')}
          </label>
        )
      })}
    </fieldset>
  )
}
function paperKey(link: string) {
  const url = safeUrl(link)
  if (!url) return ''
  if (/^(www\.)?arxiv\.org$/i.test(url.hostname)) {
    const id = url.pathname.match(/^\/(abs|pdf|html)\/(\d{4}\.\d{4,5})(v\d+)?(\.pdf)?\/?$/i)
    if (id) return 'arxiv:' + id[2]
  }
  return url.href.replace(/\/$/, '')
}
function MatchPaper({ meta, change }: { meta: Metadata; change: (patch: Partial<Metadata>) => void }) {
  const t = useLang()
  const [match, set] = useState<Item>()
  const key = paperKey(meta.paper)
  useEffect(() => {
    set(undefined)
    if (!key) return
    let active = true
    const timer = setTimeout(
      () =>
        loadIndex()
          .then((items) => {
            if (active) set(items.find((i) => isFigure(i) && paperKey(i.link) === key))
          })
          .catch(() => {}),
      250,
    )
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [key])
  if (!match || key !== paperKey(match.link)) return null
  const { title, authors, year, venue, tags } = match
  const fields = { title, authors, year, venue, tags: tags.join(', ') }
  const patch = Object.fromEntries(
    Object.entries(fields).filter(
      ([key, value]) =>
        value &&
        value.length <=
          { title: 300, authors: 1000, venue: 80, year: 4, tags: 200 }[key as keyof typeof fields] &&
        !meta[key as keyof Metadata].trim(),
    ),
  )
  if (!Object.keys(patch).length) return null
  return (
    <button type="button" className="fill-paper" onClick={() => change(patch)}>
      <BookOpen size={17} />
      <span>
        {t('Fill empty fields from the gallery', '用图库记录补全空白字段')}
        <small>{title}</small>
      </span>
      <ArrowUpRight size={16} />
    </button>
  )
}
export function Fields({
  meta,
  change,
  check = false,
  mode,
}: {
  meta: Metadata
  change: (patch: Partial<Metadata>) => void
  check?: boolean
  mode: 'edit' | 'details' | 'license'
}) {
  const t = useLang()
  const figure = isPaper(meta.kind),
    publication = figure || meta.kind === 'examples'
  const errors = check ? validate(meta, t) : {}
  function input(
    key: Exclude<keyof Metadata, 'kind'>,
    name: string,
    placeholder: string,
    maxLength: number,
    wide = true,
  ) {
    const error = errors[key]
    return (
      <label className={wide ? 'field-wide' : ''}>
        <span>{name}</span>
        <input
          className="field"
          value={meta[key] || ''}
          name={key}
          required={key !== 'tags'}
          type={key === 'paper' ? 'url' : 'text'}
          inputMode={key === 'year' ? 'numeric' : undefined}
          placeholder={placeholder}
          maxLength={maxLength}
          aria-invalid={!!error}
          aria-describedby={error ? 'invalid-' + key : undefined}
          onChange={(e) =>
            change({
              [key]:
                key === 'tags' || key === 'authors'
                  ? e.target.value.replace(/，/g, ',')
                  : e.target.value,
            })
          }
        />
        {error && (
          <small id={'invalid-' + key} className="field-error">
            {error}
          </small>
        )}
      </label>
    )
  }
  return (
    <div className="desk-fields">
      {mode !== 'license' && (
        <>
          {mode === 'edit' && figure && (
            <div className="field-wide">
              <FigureKind kind={meta.kind} change={(kind) => change({ kind })} />
            </div>
          )}
          {input(
            'paper',
            figure ? t('Paper URL', '论文链接') : t('Website', '网站链接'),
            figure ? 'https://arxiv.org/abs/…' : 'https://…',
            1000,
          )}
          {mode === 'details' && <MatchPaper meta={meta} change={change} />}
          {input(
            'title',
            figure ? t('Paper title', '论文标题') : t('Name', '名称'),
            figure ? t('Full title of the paper', '论文完整标题') : t('Resource name', '资源名称'),
            300,
          )}
          {figure &&
            input(
              'authors',
              t('Authors', '作者'),
              t('Separate names with commas', '多位作者用逗号分隔'),
              1000,
            )}
          {publication && (
            <>
              {input('venue', t('Venue', '发表会议或平台'), 'CVPR, SIGGRAPH, arXiv…', 80, false)}
              {input('year', t('Year', '年份'), t('YYYY', '四位年份'), 4, false)}
            </>
          )}
          {input('tags', t('Topics (optional)', '主题（选填）'), '3D, Rendering, Robotics', 200)}
        </>
      )}
      {mode !== 'details' &&
        input(
          'license',
          t('License or permission', '许可或授权说明'),
          t('e.g. CC BY 4.0 or author permission', '如 CC BY 4.0 或已获作者许可'),
          120,
        )}
    </div>
  )
}
