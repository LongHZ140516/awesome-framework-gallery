import { Search, Command } from 'lucide-react'
import { useLang } from './shared'
import { ColorRow } from './ColorRow'
import PrintWall from './PrintWall'
import type { Item } from '../../lib/gallery'

export default function Cover({ count, prints }: { count: number; prints: Item[] }) {
  const t = useLang()
  return (
    <section id="hero" className="cover-spread">
      <div className="wrap">
        <div className="cover-type">
          <h1>
            Paper{' '}
            <em>
              Gallery
              <svg viewBox="0 0 320 20" aria-hidden="true" preserveAspectRatio="none">
                <path
                  d="M5 16 Q124 -2 314 8 Q219 2 96 13"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                />
              </svg>
            </em>
          </h1>
          <p>
            {t(
              'Explore research figures, project pages and design tools for your next paper.',
              '从论文插图、项目主页和设计工具中，为下一篇论文找灵感。',
            )}
          </p>
          <button className="cover-search" onClick={() => window.dispatchEvent(new Event('pg-search'))}>
            <Search size={20} />
            <span>{t('Search ' + count + ' resources…', '搜索 ' + count + ' 个资源…')}</span>
            <kbd>
              <Command size={13} /> K
            </kbd>
          </button>
          <ColorRow />
        </div>
        <PrintWall items={prints} />
      </div>
    </section>
  )
}
