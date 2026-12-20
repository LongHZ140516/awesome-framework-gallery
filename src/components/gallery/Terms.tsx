import { useState, useEffect, useRef } from 'react'
import {
  BookOpen,
  ShieldCheck,
  Files,
  Mail,
  Flag,
  Scale,
  CalendarDays,
  ChevronDown,
  ArrowUpRight,
  List,
  Link2,
} from 'lucide-react'
import { base } from '../../lib/gallery'
import { useLang, Copy } from './shared'

const chapters = [
  ['purpose', BookOpen, 'Nature of the Website', '网站性质', 'About the gallery', '网站性质'],
  [
    'copyright',
    ShieldCheck,
    'Copyright Ownership & Licensing',
    '版权归属与许可',
    'Copyright & licensing',
    '版权与许可',
  ],
  [
    'indexing',
    Files,
    'Fair Use & Indexing Policy',
    '合理使用与索引政策',
    'Fair use & indexing',
    '合理使用与索引',
  ],
  [
    'takedown',
    Mail,
    'Copyright Infringement & Takedown',
    '版权侵权与下架',
    'Takedown requests',
    '下架申请',
  ],
  ['abuse', Flag, 'Abuse & Inappropriate Content', '滥用与不当内容', 'Reporting abuse', '举报不当内容'],
  [
    'liability',
    Scale,
    'Disclaimer of Warranties & Liability',
    '保证与责任免责声明',
    'Warranties & liability',
    '保证与责任',
  ],
] as const
const number = (i: number) => String(i + 1).padStart(2, '0')

export default function Terms() {
  const t = useLang()
  const [active, setActive] = useState(0)
  const [open, expand] = useState(false)
  const [url, setUrl] = useState('')
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    setUrl(location.origin + location.pathname)
    const sections = chapters.map(([key]) => document.getElementById(key)!)
    function update() {
      const line = (nav.current?.getBoundingClientRect().top || 0) + 82
      const end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3
      let section = 0
      sections.forEach((element, i) => {
        if (element.getBoundingClientRect().top <= Math.min(210, line)) section = i
      })
      setActive(end ? sections.length - 1 : section)
    }
    function outside(e: Event) {
      if (!nav.current?.contains(e.target as Node)) expand(false)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [])
  const contact = base + '/about/contact/'
  const body = [
    <p>
      {t('Paper Gallery is a ', 'Paper Gallery 是一个致力于连接科学与设计的')}
      <strong>{t('non-profit academic index and curation platform', '非营利学术索引与策展平台')}</strong>
      {t(
        ' dedicated to bridging science and design. We curate exceptional paper figures and web layouts solely for educational, research, and inspirational purposes. We do not engage in any commercial activity, sales, or monetization of the indexed content.',
        '。我们精选优秀的论文插图与网页布局，仅供教育、研究和获取灵感之用。我们不从事任何商业活动，也不出售所收录的内容或以此营利。',
      )}
    </p>,
    <>
      <p>
        {t('This website acts as a directory. ', '本站提供目录索引服务。')}
        <strong>{t('Paper Gallery claims no ownership', 'Paper Gallery 不主张拥有')}</strong>
        {t(
          ' over the original academic papers, figures, datasets, code, or project pages displayed or linked herein.',
          '本站展示或链接的原始学术论文、插图、数据集、代码或项目页面的所有权。',
        )}
      </p>
      <ul>
        <li>
          <strong>{t('Ownership', '权利归属')}</strong>
          <p>
            {t(
              'All intellectual property rights belong to the respective original authors, institutions, and publishers (e.g., IEEE, CVF, Springer, Nature, ACM).',
              '所有知识产权均归相应的原作者、机构及出版方所有（例如 IEEE、CVF、Springer、Nature 和 ACM）。',
            )}
          </p>
        </li>
        <li>
          <strong>{t('Compliance', '遵守许可')}</strong>
          <p>
            {t(
              'Users accessing content through this site must strictly comply with the original licensing terms set forth by the content owners.',
              '用户通过本站访问内容时，必须严格遵守内容权利人规定的原始许可条款。',
            )}
          </p>
        </li>
        <li>
          <strong>{t('Attribution', '署名与出处')}</strong>
          <p>
            {t(
              'We strive to provide accurate attribution and direct links to official sources (DOI, ArXiv, Project Page) to ensure credit is given where due.',
              '我们尽力提供准确署名和指向官方来源（DOI、ArXiv、项目主页）的直接链接，确保原作者获得应有的认可。',
            )}
          </p>
        </li>
      </ul>
    </>,
    <>
      <h3>{t('Previews Only', '仅供预览')}</h3>
      <p>
        {t(
          'Images displayed are screen-resolution previews used strictly for indexing and visual navigation. They are not substitutes for the original high-resolution academic works. This usage is intended to fall under "Fair Use" for scholarship and research.',
          '本站展示的是屏幕分辨率的预览图，仅用于索引和视觉导航，不能替代原始高分辨率学术作品。此类使用旨在符合以学术和研究为目的的“合理使用”范畴。',
        )}
      </p>
      <h3>{t('No Hosting of PDFs', '不托管 PDF 全文')}</h3>
      <p>
        {t(
          'We do NOT host full-text PDF files. All download actions redirect users to the official repositories or publisher websites.',
          '我们不托管 PDF 全文文件。所有下载操作均会将用户引导至官方仓库或出版方网站。',
        )}
      </p>
    </>,
    <>
      <p>
        {t(
          'We rigorously respect intellectual property rights. If you are a copyright holder and believe your work has been indexed improperly or without necessary permission, please contact us immediately.',
          '我们严格尊重知识产权。如果您是版权持有人，并认为您的作品被不当收录或未经必要许可被收录，请立即与我们联系。',
        )}
      </p>
      <p className="removal-time">
        {t('Upon receipt of a valid removal request, we will ', '收到有效的下架申请后，我们将')}
        <strong>
          {t(
            'expedite the removal of the disputed content within 24 hours',
            '在 24 小时内加急移除有争议的内容',
          )}
        </strong>
        {t('.', '。')}
      </p>
      <a href={contact + '?topic=takedown'} className="primary">
        <Mail size={16} />
        {t('Submit Takedown Request', '提交下架申请')}
        <ArrowUpRight size={15} />
      </a>
    </>,
    <>
      <p>
        {t(
          'We maintain a professional academic standard. If you encounter any content that is malicious, spam, or widely offensive, please report it. We reserve the right to remove any content at our sole discretion to maintain the integrity of the gallery.',
          '我们遵循专业的学术标准。如发现恶意内容、垃圾信息或引起广泛反感的内容，请向我们举报。为维护图库的完整性，我们保留自行决定移除任何内容的权利。',
        )}
      </p>
      <a href={contact + '?topic=abuse'} className="soft">
        <Flag size={16} />
        {t('Report Abuse', '举报不当内容')}
        <ArrowUpRight size={15} />
      </a>
    </>,
    <ul>
      <li>
        <strong>{t('"As Is" Basis', '按现状提供')}</strong>
        <p>
          {t(
            'The services and content are provided on an "as is" and "as available" basis without any warranties of any kind, express or implied.',
            '服务和内容按“现状”和“可用性”提供，不作任何形式的明示或默示保证。',
          )}
        </p>
      </li>
      <li>
        <strong>{t('Accuracy', '准确性')}</strong>
        <p>
          {t(
            'We do not warrant the accuracy, completeness, or reliability of any content. Users are responsible for verifying information with original sources.',
            '我们不保证任何内容的准确性、完整性或可靠性。用户有责任向原始来源核实信息。',
          )}
        </p>
      </li>
      <li>
        <strong>{t('External Links', '外部链接')}</strong>
        <p>
          {t(
            'This site contains links to third-party websites. We are not responsible for the content, privacy policies, or practices of any third-party sites. Accessing them is at your own risk.',
            '本站包含指向第三方网站的链接。我们不对任何第三方网站的内容、隐私政策或行为负责。访问这些网站的风险由用户自行承担。',
          )}
        </p>
      </li>
      <li>
        <strong>{t('Limitation of Liability', '责任限制')}</strong>
        <p>
          {t(
            'In no event shall Paper Gallery or its contributors be liable for any direct, indirect, incidental, or consequential damages arising out of the use or inability to use this website.',
            '在任何情况下，Paper Gallery 或其贡献者均不对因使用或无法使用本网站而产生的任何直接、间接、附带或后果性损害承担责任。',
          )}
        </p>
      </li>
    </ul>,
  ]
  const current = chapters[active]
  return (
    <article className="terms wrap">
      <header className="terms-mast">
        <h1>
          {t('Terms of Use', '使用条款')} <em>{t('& Copyright Disclaimer', '与版权声明')}</em>
        </h1>
        <div>
          <div className="terms-date">
            <CalendarDays size={16} />
            <time dateTime="2026-01">{t('Last updated January 2026', '更新于 2026 年 1 月')}</time>
          </div>
          <p>
            {t(
              'By accessing or using Paper Gallery, you acknowledge that you have read, understood, and agree to be bound by these Terms. If you do not agree to these Terms, please do not use this website.',
              '访问或使用 Paper Gallery，表示您确认已阅读、理解并同意受本条款的约束。如果您不同意本条款，请勿使用本网站。',
            )}
          </p>
        </div>
      </header>
      <div className="terms-layout">
        <nav
          className="terms-nav"
          ref={nav}
          aria-label={t('On this page', '本页目录')}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && open) {
              expand(false)
              nav.current?.querySelector('button')?.focus()
            }
          }}
        >
          <div>
            <List size={16} />
            {t('On this page', '本页目录')}
          </div>
          <button aria-expanded={open} aria-controls="terms-links" onClick={() => expand(!open)}>
            <List size={17} />
            <i>{number(active)}</i>
            {t(current[4], current[5])}
            <ChevronDown size={16} />
          </button>
          <ol id="terms-links" data-open={open}>
            {chapters.map(([key, , , , en, cn], i) => (
              <li key={key}>
                <a
                  href={'#' + key}
                  onClick={() => expand(false)}
                  aria-current={active === i ? 'location' : undefined}
                >
                  <i>{number(i)}</i>
                  {t(en, cn)}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="terms-text">
          {chapters.map(([key, Icon, en, cn], i) => (
            <section key={key} id={key} aria-labelledby={key + '-title'} tabIndex={-1}>
              <div className="chapter-title">
                <span>
                  <Icon size={19} />
                </span>
                <h2 id={key + '-title'}>{t(en, cn)}</h2>
                <Copy label={t('Copy section link', '复制章节链接')} text={url + '#' + key}>
                  <Link2 aria-hidden size={17} />
                  <span className="sr-only">{t('Copy link to ', '复制链接 · ') + t(en, cn)}</span>
                </Copy>
              </div>
              {body[i]}
            </section>
          ))}
        </div>
      </div>
    </article>
  )
}
