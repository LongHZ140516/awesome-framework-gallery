import { useState, useRef, useEffect } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Play, Pause } from 'lucide-react'
import { destination, isFigure, picture, shortTitle, type Item } from '../../lib/gallery'
import { Metadata } from './Venue'
import { Modal, Save, useLang } from './shared'
import { exploreColor } from './ColorRow'

export default function QuickLook({
  items,
  initial,
  close,
  beforeOpen,
  onColor = exploreColor,
}: {
  items: Item[]
  initial: Item
  close: () => void
  beforeOpen?: (item: Item) => void
  onColor?: (color: string) => void
}) {
  const t = useLang()
  const [current, show] = useState(initial.id)
  const index = Math.max(
      0,
      items.findIndex((i) => i.id === current),
    ),
    item = items[index] || initial
  const swipe = useRef<[number, number] | null>(null)
  const [playing, play] = useState(false)
  const [direction, move] = useState(1)
  const count = items.length
  const [slots, resize] = useState(() => (matchMedia('(max-width: 600px)').matches ? 5 : 9))
  const start = Math.max(0, Math.min(index - Math.floor(slots / 2), count - slots))
  const sequence = items.slice(start, start + slots)
  const playTitle = playing ? t('Pause slideshow', '暂停轮播') : t('Play slideshow', '自动轮播')
  const next = count ? items[(index + 1) % count] : initial
  function turn(n: number) {
    play(false)
    move(n)
    if (count > 1) show(items[(index + n + count) % count].id)
  }
  useEffect(() => {
    const media = matchMedia('(max-width:600px)')
    const fit = () => resize(media.matches ? 5 : 9)
    const pause = () => {
      if (document.hidden) play(false)
    }
    media.addEventListener('change', fit)
    document.addEventListener('visibilitychange', pause)
    return () => {
      media.removeEventListener('change', fit)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [])
  useEffect(() => {
    if (!playing || count < 2) return
    const timer = setTimeout(() => {
      move(1)
      show(next.id)
    }, 5000)
    return () => clearTimeout(timer)
  }, [playing, count, next?.id])
  useEffect(() => {
    if (count === 0) close()
  }, [count, close])

  return (
    <Modal wide="look" name={t('Quick view', '快速预览')} onClose={close} onArrow={turn}>
      <div
        className="look-frame"
        data-back={direction < 0}
        onTouchStart={(e) => {
          swipe.current = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null
        }}
        onTouchCancel={() => {
          swipe.current = null
        }}
        onTouchEnd={(e) => {
          if (!swipe.current) return
          const dx = e.changedTouches[0].clientX - swipe.current[0],
            dy = e.changedTouches[0].clientY - swipe.current[1]
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1)
          swipe.current = null
        }}
      >
        <img
          key={item.id}
          src={picture(item, true)}
          alt={item.title}
          style={{ backgroundImage: 'url(' + picture(item) + ')' }}
        />
        {playing && count > 1 && (
          <i key={'progress' + item.id} className="film-progress" aria-hidden="true" />
        )}
      </div>
      {count > 1 && (
        <div className="film-strip" role="group" aria-label={t('Slideshow controls', '幻灯浏览控件')}>
          <button
            className="circle"
            type="button"
            aria-label={t('Previous figure', '上一张')}
            onClick={() => turn(-1)}
          >
            <ArrowLeft size={17} />
          </button>
          <div className="film-frames">
            {sequence.map((print, n) => (
              <button
                key={print.id}
                type="button"
                aria-current={print.id === item.id ? 'true' : undefined}
                aria-label={String(start + n + 1) + ' · ' + shortTitle(print)}
                data-tip={shortTitle(print)}
                onClick={() => turn(start + n - index)}
              >
                <img src={picture(print)} alt="" decoding="async" />
              </button>
            ))}
          </div>
          <button
            className="circle"
            type="button"
            aria-label={t('Next figure', '下一张')}
            onClick={() => turn(1)}
          >
            <ArrowRight size={17} />
          </button>
        </div>
      )}
      <div className="spread look-caption">
        <div aria-live="polite">
          <h3 data-tip={item.title}>{shortTitle(item)}</h3>
          <Metadata item={item} />
        </div>
        {items.length > 1 && (
          <div className="row film-player">
            <span>
              {index + 1} <i>/</i> {count}
            </span>
            <button
              type="button"
              className="circle"
              aria-label={playTitle}
              aria-pressed={playing}
              onClick={() => play(!playing)}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
          </div>
        )}
      </div>
      <div className="spread look-foot" onPointerDown={() => play(false)} onFocus={() => play(false)}>
        {!!item.palette.length && (
          <div className="look-tones">
            <span>{t('Explore by color', '按颜色探索')}</span>
            {item.palette.map((hex, n) => (
              <button
                key={hex + n}
                style={{ background: hex }}
                aria-label={t('Explore color ', '查找配色 ') + hex}
                data-tip={hex}
                onClick={() => {
                  close()
                  onColor(hex)
                }}
              />
            ))}
          </div>
        )}
        <div className="row">
          <Save id={item.id} label />
          <a
            href={destination(item)}
            target={isFigure(item) ? undefined : '_blank'}
            rel="noreferrer"
            className="primary"
            onClick={() => beforeOpen?.(item)}
          >
            {isFigure(item) ? t('View details', '查看详情') : t('Open site', '访问网站')}
            <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
    </Modal>
  )
}
