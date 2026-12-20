import { useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Github,
  Globe,
  GraduationCap,
  Link2,
  UsersRound,
} from 'lucide-react'
import { base } from '../../lib/gallery'
import { AboutIndex, AboutMast, useSelection } from './About'
import { Copy, useLang } from './shared'
const teamMembers = [
  {
    name: 'Zilong Huang',
    role: 'Team Lead',
    bio: 'Words mean nothing without action.',
    zh: '言语若没有行动，便毫无意义。',
    id: 'zilonghuang',
    links: [
      {
        icon: Github,
        url: 'https://github.com/LongHZ140516',
        label: 'GitHub',
      },
      {
        icon: Globe,
        url: 'https://serein-six.vercel.app/',
        label: 'Website',
      },
      {
        icon: GraduationCap,
        url: 'https://scholar.google.com/citations?user=Nq2HLEUAAAAJ&hl=zh-CN',
        label: 'Google Scholar',
      },
    ],
  },
  {
    name: 'Junyan Ye',
    role: 'Team Member',
    bio: 'Exhaust principles and rectify the mind.',
    zh: '穷理正心。',
    id: 'junyanye',
    links: [
      {
        icon: Github,
        url: 'https://github.com/yejy53',
        label: 'GitHub',
      },
      {
        icon: Globe,
        url: 'https://yejy53.github.io/',
        label: 'Website',
      },
      {
        icon: GraduationCap,
        url: 'https://scholar.google.com/citations?user=6IbGkd4AAAAJ&hl=en&oi=ao',
        label: 'Google Scholar',
      },
    ],
  },
  {
    name: 'Jun He',
    role: 'Team Member',
    bio: 'Saying goodbye to the past is about moving towards the future.',
    zh: '告别过去，才能走向未来。',
    id: 'junhe',
    links: [
      {
        icon: Github,
        url: 'https://github.com/Hejun0915',
        label: 'GitHub',
      },
      {
        icon: GraduationCap,
        url: 'https://scholar.google.com/citations?user=ktFT40UAAAAJ&hl=zh-CN',
        label: 'Google Scholar',
      },
    ],
  },
  {
    name: 'Yaopeng Zou',
    role: 'Team Member',
    bio: 'If it ain’t broke… you probably just haven’t found the right way to make it smoke yet.',
    zh: '如果它还没坏……你大概只是还没找到让它冒烟的正确方法。',
    id: 'yaopengzou',
    links: [
      {
        icon: Github,
        url: 'https://github.com/Jasper65432',
        label: 'GitHub',
      },
      {
        icon: GraduationCap,
        url: 'https://scholar.google.com/citations?hl=zh-CN&user=xHyDLI4AAAAJ&view_op=list_works&gmla=APjjwuZ0wvmcR9YfMeXmeQ7FOR9EfD_vjv4-ZqeC_Cgx9wp1fXbQ-jVpKw5Vao7BWHU6NkgXXf1lMEir_ZExU8KfWuTlzMeKpE-sfLzXKoXHeBu3aCBU8_aQj0MS-nZilOB77jU8vg',
        label: 'Google Scholar',
      },
    ],
  },
  {
    name: 'Jingpeng Li',
    role: 'Team Member',
    bio: 'Try again. Fail again. Fail better.',
    zh: '再试，再败，败得更好。',
    id: 'jingpengli',
    links: [
      {
        icon: Github,
        url: 'https://github.com/Lijp411',
        label: 'GitHub',
      },
    ],
  },
  {
    name: 'Yi Wu',
    role: 'Team Member',
    bio: 'Where there is a will, there is a way.',
    zh: '有志者，事竟成。',
    id: 'yiwu',
    links: [
      {
        icon: Github,
        url: 'https://github.com/FIoneVE',
        label: 'GitHub',
      },
    ],
  },
  {
    name: 'Guikai Zhang',
    role: 'Team Member',
    bio: 'After long self-reflection, I choose to stay true to myself.',
    zh: '反复自省之后，我选择忠于自己。',
    id: 'guikaizhang',
    links: [
      {
        icon: Github,
        url: 'https://github.com/zgk11',
        label: 'GitHub',
      },
    ],
  },
]
type Portraits = Record<string, { key: string; palette: string[] }>
const count = teamMembers.length
const number = (i: number) => String(i).padStart(2, '0')

export default function Team({ portraits }: { portraits: Portraits }) {
  const t = useLang()
  const [index, select] = useSelection('member', teamMembers)
  const start = useRef<{ x: number; y: number } | null>(null)
  const portrait = (id: string) => base + '/media/' + portraits[id].key + '.webp'
  const [reverse, setReverse] = useState(false)
  function turn(to: number, backwards = to < index) {
    setReverse(backwards)
    select(to)
  }
  const step = (direction: number) => turn((index + direction + count) % count, direction < 0)
  const prev = t('Previous member', '上一位成员')
  const next = t('Next member', '下一位成员')
  return (
    <div className="wrap about-page">
      <AboutMast title={t('Meet the ', '认识')} accent={t('team', '团队')}>
        <p>
          {t(
            'We’re the researchers who curate the figures, project pages and design tools in Paper Gallery.',
            '我们是一群研究者，共同为 Paper Gallery 挑选论文插图、项目主页与设计工具。',
          )}
        </p>
        <a className="about-link" href={base + '/about/contact/'}>
          {t('Get in touch', '联系我们')} <ArrowUpRight size={16} />
        </a>
      </AboutMast>
      <div className="about-layout team-layout">
        <AboutIndex
          icon={UsersRound}
          title={t('Team members', '团队成员')}
          index={index}
          select={turn}
          items={teamMembers.map(({ name, id }) => ({
            label: name,
            visual: <img src={portrait(id)} width={36} height={36} alt="" />,
          }))}
        />
        <div
          className="profile-spread"
          onKeyDown={(e) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
            if (e.altKey || e.metaKey || e.ctrlKey) return
            e.preventDefault()
            if ((e.target as Element).closest('a')) {
              e.currentTarget
                .querySelector<HTMLButtonElement>('.portrait-deck')
                ?.focus({ preventScroll: true })
            }
            step(e.key === 'ArrowRight' ? 1 : -1)
          }}
        >
          <button
            type="button"
            className="portrait-deck"
            data-reverse={reverse}
            aria-label={next}
            onClick={() => step(1)}
            onTouchStart={(e) => {
              const touch = e.touches[0]
              start.current = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
            }}
            onTouchCancel={() => {
              start.current = null
            }}
            onTouchEnd={(e) => {
              if (!start.current) return
              const touch = e.changedTouches[0]
              const dx = touch.clientX - start.current.x,
                dy = touch.clientY - start.current.y
              start.current = null
              if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) {
                e.preventDefault()
                step(dx < 0 ? 1 : -1)
              }
            }}
          >
            {[2, 1, 0].map((offset) => {
              const i = (index + offset) % count
              const { id } = teamMembers[i]
              return (
                <span className="portrait-print" key={id} data-depth={offset} aria-hidden="true">
                  <img
                    src={portrait(id)}
                    width={480}
                    height={480}
                    fetchPriority={offset ? 'auto' : 'high'}
                    alt=""
                    draggable={false}
                  />
                  <span className="print-info">
                    <i>Fig. {number(i + 1)}</i>
                    <span className="print-palette">
                      {portraits[id].palette.map((color, j) => (
                        <span key={j} style={{ backgroundColor: color }} />
                      ))}
                    </span>
                  </span>
                </span>
              )
            })}
          </button>
          <div className="profile-info">
            <div className="profile-body" aria-live="polite" aria-atomic="true">
              {teamMembers.map(({ id, name, role, bio, zh, links }, i) => (
                <article inert={index !== i} key={id}>
                  <div className="person-role">
                    {t(role, role === 'Team Lead' ? '团队负责人' : '团队成员')}
                  </div>
                  <h2>{name}</h2>
                  <blockquote>“{t(bio, zh)}”</blockquote>
                  <div className="profile-links">
                    {links.map(({ url, label, icon: Icon }) => (
                      <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                        <Icon size={16} />
                        {label === 'Website'
                          ? t(label, '个人主页')
                          : label === 'Google Scholar'
                            ? t(label, '谷歌学术')
                            : label}
                        <ArrowUpRight size={13} />
                      </a>
                    ))}
                  </div>
                </article>
              ))}
            </div>
            <div className="profile-nav">
              <button className="circle" type="button" aria-label={prev} onClick={() => step(-1)}>
                <ArrowLeft size={17} />
              </button>
              <span>
                {number(index + 1)} <i>/</i> {number(count)}
              </span>
              <button className="circle" type="button" aria-label={next} onClick={() => step(1)}>
                <ArrowRight size={17} />
              </button>
            </div>
            <Copy icon label={t('Copy profile link', '复制成员链接')}>
              <Link2 size={18} />
            </Copy>
          </div>
        </div>
      </div>
    </div>
  )
}
