import { useState, useRef } from 'react'
import { Copy as CopyIcon, Send, PenLine, Link2, ShieldCheck, ArrowUpRight } from 'lucide-react'
import { base, type Kind } from '../../lib/gallery'
import { address, draftLink } from '../../lib/correspondence'
import { AboutMast } from './About'
import { Copy, useDraftReady, useLang } from './shared'
import { FigureKind, safeUrl } from './Moderation'
import ResearchPrints from './ResearchPrints'

export default function Suggest() {
  const t = useLang()
  const ready = useDraftReady()
  const [kind, choose] = useState<Kind>('header')
  const [link, setLink] = useState(''),
    [figure, setFigure] = useState(''),
    [note, setNote] = useState('')
  const [checked, check] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const paper = link.trim()
  const url = safeUrl(paper)
  const label = kind === 'header' ? t('Header figure', '论文头图') : t('Pipeline', '方法流程图')
  const subject = '[Paper Gallery] ' + t('Figure submission', '插图投稿') + ' · ' + label
  const message = [paper, label, figure.trim(), note.trim()].filter(Boolean).join('\n')
  const mailto = draftLink(subject, message)
  const invalid = checked && !url
  return (
    <div className="wrap about-page workbench submit-desk">
      <AboutMast title={t('Submit a ', '投稿')} accent={t('figure', '插图')}>
        <p>
          {t(
            'Send us a link to a paper you’d like to see in the gallery. We check the figure, attribution and permissions before publication.',
            '只需提供论文链接。我们会在收录前核对插图、作者、来源和使用许可。',
          )}
        </p>
        <a className="about-link" href={base + '/about/terms/'}>
          {t('Terms of use', '使用条款')}
          <ArrowUpRight size={15} />
        </a>
      </AboutMast>
      <div className="mail-submission">
        <div className="submit-layout desk-enter">
          <div>
            <div className="desk-heading" inert={!ready}>
              <h2>{t('Your figure', '你的插图')}</h2>
              <FigureKind kind={kind} change={choose} />
            </div>
            <div className="submission-print">
              <ResearchPrints key={kind} />
              <strong>{figure.trim() || label}</strong>
              <span>
                <Link2 size={15} />
                {url?.hostname || t('A paper link is all we need', '提供论文链接即可')}
              </span>
            </div>
          </div>
          <form
            className="desk-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              check(true)
              if (!url) {
                field.current?.focus()
                return
              }
              window.location.href = mailto
            }}
          >
            <div className="desk-heading">
              <h2>{t('Paper details', '论文信息')}</h2>
              <PenLine size={19} />
            </div>
            <label>
              {t('Paper URL', '论文链接')}
              <input
                className="field"
                type="url"
                name="paper"
                disabled={!ready}
                placeholder="https://arxiv.org/abs/…"
                ref={field}
                maxLength={1000}
                value={link}
                required
                aria-invalid={invalid}
                aria-describedby={invalid ? 'url-error' : undefined}
                onChange={(e) => setLink(e.target.value)}
              />
              {invalid && (
                <small id="url-error" className="field-error">
                  {t('Enter a full http or https link.', '请填写完整的 http 或 https 链接。')}
                </small>
              )}
            </label>
            <label>
              {t('Figure number or page (optional)', '图号或页码（选填）')}
              <input
                className="field"
                name="figure"
                disabled={!ready}
                placeholder={t('e.g. Figure 2, page 4', '例如第 4 页图 2')}
                value={figure}
                maxLength={64}
                onChange={(e) => setFigure(e.target.value)}
              />
            </label>
            <label>
              {t('Note to the team (optional)', '给团队的留言（选填）')}
              <textarea
                className="field"
                rows={3}
                name="note"
                disabled={!ready}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('What caught your eye?', '这张图最吸引你的地方是什么？')}
              />
            </label>
            <div className="desk-buttons">
              {url ? (
                <Copy label={t('Copy submission', '复制投稿信息')} text={subject + '\n\n' + message}>
                  <CopyIcon size={16} />
                  {t('Copy details', '复制信息')}
                </Copy>
              ) : (
                <button className="soft" type="button" disabled>
                  <CopyIcon size={16} />
                  {t('Copy details', '复制信息')}
                </button>
              )}
              <button className="primary" type="submit" disabled={!ready}>
                <Send size={16} />
                {t('Open email app', '打开邮件应用')}
              </button>
            </div>
            <div className="mail-guidance">
              <ShieldCheck size={16} />
              <p>
                {t(
                  'Confirm and send in your email app, or copy the details and email ',
                  '请在邮件应用中确认发送，或复制投稿信息发至 ',
                )}
                <a href={url ? mailto : 'mailto:' + address}>{address}</a>
                {t('.', '。')}
              </p>
            </div>
            {mailto.length > 1900 && (
              <p role="status">
                {t(
                  'Long drafts may be cut off. Copy the details first.',
                  '内容较长，建议先复制投稿信息，避免邮件应用截断内容。',
                )}
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}
