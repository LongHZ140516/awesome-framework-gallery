import ImageZoom from './ImageZoom'
import { Metadata } from './Venue'
import { useState, useEffect } from 'react'
import {
  ArrowLeft,
  ChevronDown,
  AlignLeft,
  ArrowRight,
  BookOpen,
  Copy as CopyIcon,
  Globe,
  Github,
  Link2,
  Maximize2,
  Quote,
} from 'lucide-react'
import {
  base,
  detail,
  kinds,
  loadIndex,
  shortTitle,
  summary,
  type Item,
  type Paper,
} from '../../lib/gallery'
import { Thumb, Save, Copy, useLang } from './shared'

export default function Reader({
  item,
  family,
  related,
}: {
  item: Paper
  family: Item[]
  related: Item[]
}) {
  const t = useLang()
  const [zoom, open] = useState(false),
    [rgb, mode] = useState(false)
  const [sequence, set] = useState<string[]>([])
  const [returning, from] = useState(false)
  const index = sequence.indexOf(item.id)
  const fallback = base + '/images/' + item.kind + '/'
  useEffect(() => {
    const chain = JSON.parse(sessionStorage.getItem('pg.sequence') || '[]')
    if (chain.includes(item.id) && chain.length > 1) set(chain)
    else
      loadIndex()
        .then((all) => set(all.filter((i) => i.kind === item.kind).map((i) => i.id)))
        .catch(() => {})
    const navigation = sessionStorage.getItem('pg.readerNext')
    sessionStorage.removeItem('pg.readerNext')
    if (navigation === location.pathname) from(true)
    else if (document.referrer) {
      const prev = new URL(document.referrer)
      from(
        prev.origin === location.origin &&
          prev.pathname.startsWith(base + '/') &&
          !prev.pathname.includes('/images/header-') &&
          !prev.pathname.includes('/images/pipeline-'),
      )
    }
  }, [])
  function switchTo(path: string) {
    if (returning) sessionStorage.setItem('pg.readerNext', path)
    location.replace(path)
  }
  function turn(by: number) {
    if (index < 0) return
    switchTo(
      base +
        '/images/' +
        encodeURIComponent(sequence[(index + by + sequence.length) % sequence.length]) +
        '/',
    )
  }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        document.querySelector('dialog[open]') ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey
      )
        return
      if (e.key === 'ArrowLeft') turn(-1)
      if (e.key === 'ArrowRight') turn(1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [sequence, returning])
  return (
    <div className="wrap reader">
      <div className="spread backline">
        <a
          className="text-link"
          href={fallback}
          onClick={(e) => {
            if (returning) {
              e.preventDefault()
              history.back()
            }
          }}
        >
          <ArrowLeft size={17} />
          {t('Back to gallery', '返回图库')}
        </a>
        <div className="row pager">
          <button
            className="circle"
            aria-label={t('Previous figure', '上一张')}
            disabled={index < 0}
            onClick={() => turn(-1)}
          >
            <ArrowLeft size={17} />
          </button>
          <span>{index >= 0 ? index + 1 + ' / ' + sequence.length : summary(item)}</span>
          <button
            className="circle"
            aria-label={t('Next figure', '下一张')}
            disabled={index < 0}
            onClick={() => turn(1)}
          >
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
      <div className="reading">
        <div>
          {family.length > 1 && (
            <div className="category siblings">
              {family.map((i) => {
                const same = family.filter((j) => j.kind === i.kind)
                return (
                  <a
                    key={i.id}
                    aria-current={item.id === i.id ? 'page' : undefined}
                    href={detail(i)}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                        e.preventDefault()
                        switchTo(detail(i))
                      }
                    }}
                  >
                    {t(...kinds[i.kind])}
                    {same.length > 1 ? ' ' + (same.indexOf(i) + 1) : ''}
                  </a>
                )
              })}
            </div>
          )}
          <button
            className="paper-image"
            onClick={() => open(true)}
            aria-label={t('Enlarge figure', '放大插图')}
          >
            <Thumb item={item} big eager />
          </button>
          <div className="spread note">
            <span>
              {t('Academic preview only. © Original authors.', '仅供学术预览，版权归原作者所有。')}
            </span>
            <button className="text-link" onClick={() => open(true)}>
              <Maximize2 size={15} />
              {t('Enlarge', '放大')}
            </button>
          </div>
          <div className="colors">
            <div className="spread">
              <h3>{t('Color palette', '提取配色')}</h3>
              <div className="row">
                <button className="icon" onClick={() => mode(!rgb)}>
                  {rgb ? 'RGB' : 'HEX'}
                </button>
                <Copy text={item.palette.map((hex) => format(hex, rgb)).join(', ')}>
                  <CopyIcon size={14} />
                  {t('Copy all', '复制全部')}
                </Copy>
              </div>
            </div>
            <div className="swatches">
              {item.palette.map((hex, n) => (
                <Copy key={hex + n} text={format(hex, rgb)}>
                  <span style={{ backgroundColor: hex }} />
                  {format(hex, rgb)}
                </Copy>
              ))}
            </div>
          </div>
        </div>
        <article className="paper-info">
          <Metadata item={item} />
          <h1>{item.title}</h1>
          <p className="authors">{item.authors}</p>
          <div className="row links">
            {item.link && (
              <a href={item.link} className="primary" target="_blank" rel="noreferrer">
                <BookOpen size={16} />
                {t('Read paper', '阅读论文')}
              </a>
            )}
            {item.cite && (
              <Copy text={item.cite}>
                <Quote size={16} />
                BibTeX
              </Copy>
            )}
            <Save id={item.id} label />
            {item.project && (
              <a className="soft" href={item.project} target="_blank" rel="noreferrer">
                <Globe size={16} />
                {t('Project page', '项目主页')}
              </a>
            )}
            {item.code && (
              <a className="soft" href={item.code} target="_blank" rel="noreferrer">
                <Github size={16} />
                {t('Code', '代码')}
              </a>
            )}
            <Copy icon label={t('Copy link', '复制链接')}>
              <Link2 size={18} />
            </Copy>
          </div>
          <div className="facts">
            <div>
              {t('License', '许可')} <span>{item.license || t('Unspecified', '未注明')}</span>
            </div>
            <div>
              {t('Topics', '主题')}{' '}
              <span>
                {item.tags.map((tag) => (
                  <a key={tag} href={fallback + '?tag=' + encodeURIComponent(tag)}>
                    {tag}
                  </a>
                ))}
              </span>
            </div>
          </div>
          {item.abstract && (
            <details>
              <summary>
                <AlignLeft size={17} />
                {t('Abstract', '论文摘要')}
                <ChevronDown size={17} />
              </summary>
              <p>{item.abstract}</p>
            </details>
          )}
        </article>
      </div>
      <div className="related">
        <h2>{t('Related figures', '相关插图')}</h2>
        <div className="results">
          {related.map((i) => (
            <article className="entry" key={i.id}>
              <a href={detail(i)}>
                <div className="art">
                  <Thumb item={i} />
                </div>
                <h3>{shortTitle(i)}</h3>
                <Metadata item={i} />
              </a>
            </article>
          ))}
        </div>
      </div>
      {zoom && (
        <ImageZoom
          title={shortTitle(item)}
          src={base + '/' + item.image.split('/').map(encodeURIComponent).join('/')}
          close={() => open(false)}
        />
      )}
    </div>
  )
}
function format(hex: string, rgb: boolean) {
  return rgb
    ? 'rgb(' +
        hex
          .slice(1)
          .match(/../g)!
          .map((v) => parseInt(v, 16))
          .join(',') +
        ')'
    : hex.toUpperCase()
}
