import { Venue } from './Venue'
import { useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { type Item, detail, shortTitle } from '../../lib/gallery'
import { Thumb, Save, useLang } from './shared'
export const stories = [
  [
    'header-Zhang_SkinTokens_2026',
    'Bright joints trace the same rigging method across very different characters, from the fox in the foreground to the dragon in shadow.',
    '前景的狐狸和暗处的巨龙形态各异，明亮的关节点却勾勒出同一种骨骼绑定方法。',
  ],
  [
    'pipeline-Lai_LATTICE_2025',
    'The tank stays in view from coarse geometry to fine detail. Each change in shape gives the reader a way to follow the pipeline.',
    '从粗略几何到精细结构，同一辆坦克贯穿始终，让每一步的变化都清晰可见。',
  ],
  [
    'header-Ze_TWIST2_2025',
    'The operator at the center connects four scenes, showing how human movement becomes training data for a robot.',
    '中央的操作者连接四组场景，展示人的动作如何成为机器人的训练数据。',
  ],
  [
    'header-Chen_AerialMind_2026',
    'Four aerial views frame a shared question. Matching colors connect each traffic scene to a specific tracking challenge.',
    '四组航拍画面围绕一个共同问题展开，配色将道路场景与具体的追踪难点联系起来。',
  ],
  [
    'header-Wang_PartUV_2025',
    'Repeated silhouettes make it easy to compare three ways of unwrapping a mesh. Color reveals the boundaries between parts.',
    '重复的轮廓便于比较三种网格展开方式，不同颜色清晰地标示部件边界。',
  ],
]
export default function Feature({ slides }: { slides: Item[] }) {
  const t = useLang()
  const [pos, set] = useState(0)
  const move = (by: number) => set((i) => (i + slides.length + by) % slides.length)
  const item = slides[pos],
    story = stories[pos]
  return (
    <section
      className="feature"
      id="editors-picks"
      aria-label={t('Featured figures', '精选插图')}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') move(-1)
        if (e.key === 'ArrowRight') move(1)
      }}
    >
      <a className={pos === 0 ? 'hero-img cover' : 'hero-img'} href={detail(item)} key={item.id}>
        <Thumb item={item} big />
      </a>
      <div className="feature-body">
        <div className="overline">
          <span />
          {t('Editor’s pick', '编辑精选')}
        </div>
        <div className="story" aria-live="polite" key={pos}>
          <h2>
            <a href={detail(item)}>{shortTitle(item)}</a>
          </h2>
          <div className="byline">
            {item.authors.split(',')[0]} {t('et al.', '等')}
            <Venue item={item} />
          </div>
          <p>{t(story[1], story[2])}</p>
        </div>
        <div className="spread feature-base">
          <div className="row">
            <a className="text-link" href={detail(item)}>
              {t('View figure', '查看插图')} <ArrowUpRight size={17} />
            </a>
            <Save id={item.id} />
          </div>
          <div className="row pager">
            <button
              className="circle"
              aria-label={t('Previous pick', '上一个精选')}
              onClick={() => move(-1)}
            >
              <ArrowLeft size={17} />
            </button>
            <span>
              0{pos + 1} <em>/</em> 0{slides.length}
            </span>
            <button className="circle" aria-label={t('Next pick', '下一个精选')} onClick={() => move(1)}>
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
