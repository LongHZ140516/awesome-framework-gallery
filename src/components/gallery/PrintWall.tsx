import { useEffect, useRef, useState } from 'react'
import { Expand, Pause, Play } from 'lucide-react'
import { detail, picture, shortTitle, type Item } from '../../lib/gallery'
import { useLang, store, useSetting } from './shared'
import { exploreColor } from './ColorRow'
import QuickLook from './QuickLook'

export default function PrintWall({ items }: { items: Item[] }) {
  // Four prints per lane, offset by a quarter-cycle. The second lane runs
  // backwards and starts half a print lower to stagger the two columns.
  const offsets = [
    [20, 10, 30, 0],
    [25, 15, 35, 5],
  ]
  const t = useLang()
  const wall = useRef<HTMLDivElement>(null)
  const [inView, show] = useState(false)
  const [reduce, prefer] = useState(false)
  const [opened, select] = useState<Item | null>(null)
  const paused = useSetting('pauseWall') === 'yes'
  useEffect(() => {
    const target = wall.current!
    const observer = new IntersectionObserver(([entry]) => show(entry.isIntersecting))
    observer.observe(target)
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => prefer(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', sync)
    }
  }, [])
  const pauseLabel = paused ? t('Play motion', '播放动效') : t('Pause motion', '暂停动效')
  return (
    <div
      className="print-wall"
      ref={wall}
      role="region"
      aria-label={t('Featured figures', '精选插图')}
      data-still={paused || !inView || !!opened}
    >
      <div className="wall-frame">
        <div className="wall-plane">
          {[0, 1].map((lane) => (
            <div className="print-lane" key={lane}>
              {items.slice(lane * 4, lane * 4 + 4).map((item, i) => (
                <div
                  key={item.id}
                  className="print-cell"
                  style={{ animationDelay: -offsets[lane][i] + 's' }}
                >
                  <div className="print-sheet">
                    <a
                      className="print-link"
                      draggable={false}
                      tabIndex={-1}
                      href={detail(item)}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                        e.preventDefault()
                        select(item)
                      }}
                    >
                      <img
                        src={picture(item)}
                        draggable={false}
                        alt={item.title}
                        width={item.width}
                        height={item.height}
                        decoding="async"
                        fetchPriority={i === 0 ? 'high' : i < 2 ? 'auto' : 'low'}
                      />
                    </a>
                    <span className="print-info">
                      <i>Fig. {String(lane * 4 + i + 1).padStart(2, '0')}</i>
                      <b>{shortTitle(item)}</b>
                      <span className="print-palette">
                        {item.palette.slice(0, 5).map((color, j) => (
                          <button
                            type="button"
                            key={j}
                            tabIndex={-1}
                            aria-label={t('Find similar colors ', '查找相近配色 ') + color}
                            data-tip={t('Similar colors · ', '相近配色 · ') + color}
                            style={{ background: color }}
                            onClick={() => exploreColor(color)}
                          />
                        ))}
                      </span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="print-controls">
        <button
          className="icon"
          data-tip={t('View featured figures', '浏览精选插图')}
          aria-label={t('View featured figures', '浏览精选插图')}
          onClick={() => select(items[0])}
        >
          <Expand size={15} />
        </button>
        {!reduce && (
          <button
            className="icon motion-toggle"
            data-tip={pauseLabel}
            aria-label={pauseLabel}
            onClick={() => store('pauseWall', paused ? 'no' : 'yes')}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        )}
      </div>
      {opened && <QuickLook items={items} initial={opened} close={() => select(null)} />}
    </div>
  )
}
