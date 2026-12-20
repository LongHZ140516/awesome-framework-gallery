import { useState } from 'react'
import {
  ArrowUpRight,
  CircleHelp,
  Copy as CopyIcon,
  Files,
  Flag,
  FolderPlus,
  Mail,
  MessageCircle,
  PenLine,
  Send,
  ShieldCheck,
  Tags,
} from 'lucide-react'
import { base } from '../../lib/gallery'
import { address, draftLink } from '../../lib/correspondence'
import { AboutIndex, AboutMast, useSelection } from './About'
import Choice from './Choice'
import { Copy, useDraftReady, useLang } from './shared'

const topics = [
  {
    id: 'feedback',
    icon: MessageCircle,
    label: ['General feedback', '意见反馈'],
    hint: ['What would you like to see in Paper Gallery?', '你希望 Paper Gallery 有哪些改进？'],
  },
  {
    id: 'correction',
    icon: PenLine,
    label: ['Listing correction', '信息纠错'],
    hint: [
      'Paste the gallery link and tell us what needs to change.',
      '请附上收录页面的链接，并告诉我们需要更正的内容。',
    ],
  },
  {
    id: 'project',
    icon: FolderPlus,
    label: ['Project suggestion', '推荐项目'],
    hint: [
      'Share the project link and tell us what makes it worth a look.',
      '请附上项目链接，简单介绍一下它的亮点。',
    ],
  },
  {
    id: 'takedown',
    icon: ShieldCheck,
    label: ['Takedown request', '下架申请'],
    hint: [
      'Include the gallery link, the original work and your relationship to it.',
      '请附上收录页面链接、原作出处，并说明你与作品的关系。',
    ],
  },
  {
    id: 'abuse',
    icon: Flag,
    label: ['Report abuse', '举报不当内容'],
    hint: [
      'Paste the page link and describe the content you’re reporting.',
      '请附上页面链接，并描述你要举报的内容。',
    ],
  },
  {
    id: 'help',
    icon: CircleHelp,
    label: ['Technical support', '使用帮助'],
    hint: [
      'Which page were you on? Tell us what you tried and what happened.',
      '请附上页面链接，并描述你的操作和遇到的问题。',
    ],
  },
] satisfies { id: string; icon: typeof Mail; label: [string, string]; hint: [string, string] }[]

function Postage() {
  return (
    <svg className="postage" viewBox="0 0 214 124" fill="none" aria-hidden="true">
      <g className="airmail">
        <path fill="currentColor" d="M116 6H208V118H116Z" />
        <path
          d="M116 6H208V118H116Z"
          stroke="var(--solid)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray=".01 7.84"
        />
        <g stroke="var(--letter-ink)" strokeWidth=".9">
          <path d="M123 13H201V111H123Z M126 16H198V91H126Z" />
          <path d="M126 78L148 65L166 76L184 64L198 72M126 82L150 68L166 79L184 67L198 76M126 86L150 72L166 83L184 71L198 80M126 90L150 76L166 87L184 75L198 84M132 91L150 80L166 91L184 79L198 88M139 91L150 84L161 91M146 91L150 88L155 91M172 91L184 83L196 91M178 91L184 87L190 91" />
          <path d="M128 33H145Q144 29 141 30Q136 23 132 30H128M179 57H196M183 54H196Q194 50 192 51Q186 45 183 51" />
          <g className="paper-plane" strokeLinejoin="round">
            <path d="M134 44L189 25L171 63L158 51L149 57L151 47Z" fill="var(--letter-ink)" />
            <path d="M149 57L151 47L188 26L158 51Z" fill="currentColor" />
          </g>
        </g>
        <text
          x="162"
          y="104"
          fontFamily="Georgia,serif"
          fontStyle="italic"
          fontSize="10.5"
          textAnchor="middle"
          fill="var(--letter-ink)"
        >
          Paper Gallery
        </text>
      </g>
      <g className="postmark" stroke="currentColor" strokeWidth="1.3">
        <path d="M6 56Q22 48 40 56T73 56 M6 62Q22 54 40 62T73 62 M6 68Q22 60 40 68T73 68 M6 74Q22 66 40 74T73 74" />
        <circle cx="109" cy="64" r="37" />
        <circle cx="109" cy="64" r="34" strokeWidth=".6" />
        <circle cx="109" cy="64" r="23" />
        <path id="postmark-ring" d="M80 64a29 29 0 1 1 58 0a29 29 0 1 1 -58 0" stroke="none" />
        <g fontFamily="Georgia,serif" textAnchor="middle" fill="currentColor" stroke="none">
          <text x="108" y="71" fontSize="22" fontStyle="italic" letterSpacing="-1">
            PG
          </text>
          <text fontSize="8" letterSpacing="1.5">
            <textPath href="#postmark-ring" startOffset="25%">
              PAPER GALLERY
            </textPath>
            <textPath href="#postmark-ring" startOffset="75%">
              • AIR MAIL •
            </textPath>
          </text>
        </g>
      </g>
    </svg>
  )
}

export default function Contact() {
  const t = useLang()
  const ready = useDraftReady()
  const [index, select] = useSelection('topic', topics)
  const [draft, write] = useState('')
  const topic = topics[index]
  const title = t('Choose a topic', '选择联系主题')
  const subject = t(...topic.label)
  const mailSubject = '[Paper Gallery] ' + subject
  const copy = t('Copy draft', '复制草稿')
  // Only the topic is kept in the page URL. Drafts stay in this component.
  const mailto = draftLink(mailSubject, draft)
  return (
    <div className="wrap about-page">
      <AboutMast title={t('Get in ', '联系')} accent={t('touch', '我们')}>
        <p>
          {t(
            'Write to the team below. To share a header figure or method diagram from your paper, use our submission form.',
            '有反馈或疑问，可以在下方给团队写信。分享论文头图或方法流程图，请使用投稿表单。',
          )}
        </p>
        <a className="about-link" href={base + '/submit/'}>
          {t('Submit a figure', '投稿插图')} <ArrowUpRight size={16} />
        </a>
      </AboutMast>
      <div className="about-layout contact-layout">
        <AboutIndex
          icon={Tags}
          title={title}
          index={index}
          select={select}
          items={topics.map(({ icon: Icon, label }) => ({
            label: t(...label),
            visual: <Icon size={18} />,
          }))}
        />
        <Choice
          label={title}
          icon={topic.icon}
          value={topic.id}
          options={topics.map((row) => [row.id, t(...row.label)])}
          onChange={(value) => select(topics.findIndex((row) => row.id === value))}
          render={(id, label) => {
            const Icon = topics.find((row) => row.id === id)!.icon
            return (
              <span className="row">
                <Icon size={16} />
                {label}
              </span>
            )
          }}
        />
        <section className="letter" aria-label={t('Email draft', '邮件草稿')}>
          <Postage key={topic.id} />
          <div className="letter-meta">
            <div className="letter-address">
              <span>{t('To', '收件人')}</span>
              <a href={draft ? mailto : 'mailto:' + address}>{address}</a>
              <Copy text={address} icon label={t('Copy email address', '复制邮箱地址')}>
                <CopyIcon size={15} />
              </Copy>
            </div>
            <div className="letter-subject">
              <span>{t('Subject', '主题')}</span>
              <h2 aria-live="polite">
                <span key={topic.id}>{subject}</span>
              </h2>
            </div>
          </div>
          <textarea
            disabled={!ready}
            aria-label={t('Your message', '邮件正文')}
            rows={4}
            value={draft}
            onChange={(e) => write(e.target.value)}
            placeholder={t(...topic.hint)}
          />
          <div className="letter-toolbar">
            <Copy label={copy} text={mailSubject + '\n\n' + draft}>
              <Files size={16} />
              {copy}
            </Copy>
            <a href={mailto} className="primary">
              <Send size={16} />
              {t('Open email app', '打开邮件应用')}
            </a>
          </div>
          <p className="letter-note" role="status">
            <Mail size={14} />
            {mailto.length > 1900
              ? t(
                  'Long drafts can be cut off by email apps. Copy your draft before opening.',
                  '部分邮件应用会截断较长的正文，请先复制草稿。',
                )
              : t('Review and send in your email app.', '请在邮件应用中确认并发送。')}
          </p>
        </section>
      </div>
    </div>
  )
}
