import { useEffect, useState, useRef, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy as CopyIcon,
  FileCheck2,
  ImagePlus,
  LoaderCircle,
  LockKeyhole,
  PenLine,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react'
import { base } from '../../lib/gallery'
import { AboutMast } from './About'
import { Copy, Modal, useLang } from './shared'
import {
  safeUrl,
  emptyMetadata,
  validate,
  focusInvalid,
  Fields,
  FigureKind,
  FigureView,
  Proof,
  External,
  request,
  StatusLabel,
  Offline,
  errorMessage,
  type Status,
  type Metadata,
} from './Moderation'
import ResearchPrints from './ResearchPrints'

type UploadFile = { file: File; src: string; width: number; height: number }
type Receipt = { id: string; email: string }
type Result = { status: Status; note?: string; title: string; page?: string; revision?: Metadata }

function UploadArea({
  asset,
  change,
  missing,
  checking,
}: {
  asset?: UploadFile
  change: (asset?: UploadFile) => void
  missing: boolean
  checking: (loading: boolean) => void
}) {
  const t = useLang()
  const input = useRef<HTMLInputElement>(null)
  const [drag, over] = useState(false),
    [error, report] = useState(''),
    [busy, wait] = useState(false)
  const current = useRef(0)
  useEffect(
    () => () => {
      current.current++
    },
    [],
  )
  async function choose(file?: File) {
    if (!file) return
    const serial = ++current.current
    report('')
    wait(true)
    checking(true)
    let src = ''
    try {
      if (
        !file.size ||
        file.size > 8 * 1024 * 1024 ||
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
      )
        return report(
          t('Choose a JPG, PNG or WebP up to 8 MB.', '请使用不超过 8 MB 的 JPG、PNG 或 WebP。'),
        )
      src = URL.createObjectURL(file)
      const image = new Image()
      image.src = src
      await image.decode()
      if (serial !== current.current) return
      if (image.naturalWidth * image.naturalHeight > 24000000)
        return report(
          t('Reduce the image to 24 megapixels or less.', '请将图片缩小到 2400 万像素以内。'),
        )
      change({ file, src, width: image.naturalWidth, height: image.naturalHeight })
      src = ''
    } catch {
      if (serial === current.current)
        report(t('We couldn’t read this image. Choose another file.', '无法读取这张图片，请更换文件。'))
    } finally {
      if (src) URL.revokeObjectURL(src)
      if (serial === current.current) {
        wait(false)
        checking(false)
      }
    }
  }
  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      const file = event.clipboardData?.files[0]
      if (file) {
        event.preventDefault()
        choose(file)
      }
    }
    window.addEventListener('paste', paste)
    return () => {
      window.removeEventListener('paste', paste)
    }
  }, [t('en', 'zh')])
  return (
    <div
      className="asset-editor"
      onDragOver={(e) => {
        e.preventDefault()
        over(true)
      }}
      onDragLeave={(e) => {
        if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) over(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        over(false)
        choose(e.dataTransfer.files[0])
      }}
      data-drag={drag}
    >
      <input
        ref={input}
        type="file"
        hidden
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          choose(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {asset ? (
        <div className="chosen-print">
          <FigureView src={asset.src} title={asset.file.name} />
          <div className="chosen-tools">
            <div>
              <b>{asset.file.name}</b>
              <small>
                {asset.width} × {asset.height} px ·{' '}
                {Math.max(0.01, asset.file.size / 1048576).toFixed(2)} MB
              </small>
            </div>
            <button
              type="button"
              className="icon"
              aria-label={t('Replace image', '替换图片')}
              onClick={() => input.current?.click()}
            >
              <RefreshCw size={16} />
            </button>
            <button
              type="button"
              className="icon"
              aria-label={t('Remove image', '移除图片')}
              onClick={() => {
                current.current++
                checking(false)
                wait(false)
                change()
                report('')
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
          {drag && <div className="drag-replace">{t('Drop to replace', '松开以替换图片')}</div>}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-invalid={missing || !!error}
          className="upload-target"
        >
          <ResearchPrints />
          <strong>
            {drag
              ? t('Drop to add your figure', '松开以添加插图')
              : t('Drop your figure here', '拖入你的插图')}
          </strong>
          <span>{t('or paste from your clipboard', '也可以从剪贴板粘贴')}</span>
          <span className="soft">
            <Upload size={16} />
            {t('Choose image', '选择图片')}
          </span>
        </button>
      )}
      {busy && <p role="status">{t('Reading image…', '正在读取图片…')}</p>}
      {(error || missing) && (
        <p role="alert">{error || t('Add a figure before previewing.', '请先添加插图再预览。')}</p>
      )}
      <p className="asset-limits">
        {t(
          'Still JPG, PNG or WebP · up to 8 MB and 24 MP',
          '静态 JPG、PNG 或 WebP · 上限 8 MB、2400 万像素',
        )}
      </p>
    </div>
  )
}

function Lookup({
  initial,
  close,
  revise,
}: {
  initial?: Receipt
  close: () => void
  revise?: (meta: Metadata, email: string) => void
}) {
  const t = useLang()
  const [result, set] = useState<Result>(),
    [busy, wait] = useState(false),
    [error, report] = useState('')
  const [email, mail] = useState(initial?.email || '')
  async function check(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    report('')
    wait(true)
    try {
      const id = String(new FormData(e.currentTarget).get('id')).trim()
      set(await request<Result>('receipt', { id, email }))
    } catch (err) {
      report(
        (err as { status: number }).status === 404
          ? t('Check the reference and email and try again.', '编号和邮箱不匹配，请核对。')
          : errorMessage(err, t),
      )
    } finally {
      wait(false)
    }
  }
  return (
    <Modal name={t('Check submission', '查询投稿进度')} onClose={close} wide="desk-modal">
      <form
        className="desk-form"
        onSubmit={check}
        onChange={() => {
          set(undefined)
          report('')
        }}
      >
        <label>
          {t('Submission reference', '投稿编号')}
          <input
            className="field"
            name="id"
            readOnly={busy}
            required
            data-focus
            defaultValue={initial?.id}
          />
        </label>
        <label>
          {t('Contact email', '联系邮箱')}
          <input
            className="field"
            type="email"
            name="email"
            readOnly={busy}
            required
            value={email}
            onChange={(e) => mail(e.target.value)}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        {result && (
          <div className="receipt-result" role="status">
            <StatusLabel status={result.status} />
            <h3>{result.title}</h3>
            {result.note && <p>{result.note}</p>}
            {result.page && (
              <a className="about-link" href={result.page}>
                {t('View in gallery', '在图库中查看')}
                <ArrowUpRight size={15} />
              </a>
            )}
            {result.revision &&
              (revise ? (
                <button
                  type="button"
                  className="about-link"
                  onClick={() => revise(result.revision!, email)}
                >
                  {t('Revise submission', '修改并重新投稿')}
                  <ArrowRight size={15} />
                </button>
              ) : (
                <p>
                  {t(
                    'Start with an empty draft to revise this submission.',
                    '请在空白草稿中查询并修改这条投稿。',
                  )}
                </p>
              ))}
          </div>
        )}
        <button className="primary" disabled={busy}>
          {busy ? <LoaderCircle className="spinning" size={17} /> : <Search size={16} />}
          {t('Check status', '查询状态')}
        </button>
      </form>
    </Modal>
  )
}

export default function Submit() {
  const t = useLang()
  const [meta, setMeta] = useState(emptyMetadata),
    [asset, change] = useState<UploadFile>()
  const [email, mail] = useState(''),
    [consent, permit] = useState(false)
  const [proof, preview] = useState(false),
    [checked, check] = useState(false)
  const [checking, inspect] = useState(false),
    [sending, wait] = useState(false),
    [error, report] = useState('')
  const [receipt, finish] = useState<Receipt>(),
    [lookup, open] = useState(false)
  const [revising, revise] = useState(false)
  const [available, service] = useState<boolean | null>(null)
  const step = receipt ? 2 : proof ? 1 : 0
  function connect() {
    service(null)
    request('status')
      .then(() => service(true))
      .catch(() => service(false))
  }
  useEffect(() => {
    connect()
  }, [])
  useEffect(
    () => () => {
      if (asset) URL.revokeObjectURL(asset.src)
    },
    [asset],
  )
  const patch = (values: Partial<Metadata>) => {
    setMeta((old) => ({ ...old, ...values }))
    permit(false)
  }
  const clean =
    !asset &&
    !email &&
    !meta.paper &&
    !meta.authors &&
    !meta.title &&
    !meta.venue &&
    !meta.tags &&
    !meta.license &&
    !meta.year
  function move(toProof: boolean) {
    preview(toProof)
    check(false)
    report('')
    window.scrollTo(0, 0)
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>('.workbench [data-step]')?.focus({ preventScroll: true }),
    )
  }
  function start(metadata = emptyMetadata(), address = '') {
    change(undefined)
    revise(!!address)
    setMeta(metadata)
    mail(address)
    permit(false)
    finish(undefined)
    open(false)
    move(false)
  }
  const emailValid = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email.trim())
  async function advance(e: FormEvent) {
    e.preventDefault()
    if (checking || sending) return
    check(true)
    const errors = validate(meta, t, proof)
    if (!asset || Object.keys(errors).length || (proof && (!emailValid || !consent))) {
      focusInvalid()
      return
    }
    if (!proof) {
      move(true)
      return
    }
    if (!available) return
    const data = new FormData()
    for (const [key, value] of Object.entries(meta)) data.set(key, value.trim())
    data.set('email', email.trim())
    data.set('permission', 'yes')
    data.set('file', asset.file)
    wait(true)
    report('')
    try {
      const { id } = await request<{ id: string }>('submit', data)
      finish({ id, email: email.trim() })
      change(undefined)
      move(false)
    } catch (err) {
      report(errorMessage(err, t))
    } finally {
      wait(false)
    }
  }
  const link = safeUrl(meta.paper)?.hostname
  return (
    <div className="wrap about-page workbench submit-desk">
      <AboutMast title={t('Submit a ', '投稿')} accent={t('figure', '插图')}>
        <p>
          {t(
            'Share a header figure or method diagram from your paper. We review every submission before it joins the gallery.',
            '分享论文头图或方法流程图。每张插图都会经过人工审核，再收录到图库。',
          )}
        </p>
        <button
          type="button"
          className="about-link"
          onClick={() => open(true)}
          disabled={!available || sending}
        >
          <Search size={15} />
          {t('Check submission status', '查询投稿进度')}
        </button>
      </AboutMast>
      {lookup && (
        <Lookup
          initial={receipt}
          close={() => open(false)}
          revise={clean || receipt ? start : undefined}
        />
      )}
      {available === false ? (
        <Offline retry={connect} />
      ) : (
        <>
          <ol className="submit-progress" aria-label={t('Submission progress', '投稿进度')}>
            {[t('Figure details', '插图信息'), t('Preview', '预览授权'), t('Receipt', '投稿回执')].map(
              (label, i) => (
                <li key={i} aria-current={i === step ? 'step' : undefined} data-done={i < step}>
                  <span>{i < step ? <Check size={14} /> : i + 1}</span>
                  {i === 0 && step === 1 ? (
                    <button type="button" disabled={sending} onClick={() => move(false)}>
                      {label}
                    </button>
                  ) : (
                    label
                  )}
                </li>
              ),
            )}
          </ol>
          {revising && !proof && !receipt && (
            <p className="revision-notice">
              {t(
                'Your previous details are filled in. Attach the figure again and review your edits to receive a new reference.',
                '已带回原投稿资料。请重新添加图片，核对修改后再提交，系统会生成新的编号。',
              )}
            </p>
          )}
          {receipt ? (
            <div className="desk-receipt desk-enter" tabIndex={-1} data-step>
              <div className="receipt-check">
                <FileCheck2 size={38} />
              </div>
              <h2>{t('Submitted for review', '已提交审核')}</h2>
              <p>{meta.title}</p>
              <div className="reference">
                <span>
                  {t('Keep this reference to track your submission.', '请保存编号，用于查询审核进度。')}
                </span>
                <div>
                  <code>{receipt.id}</code>
                  <Copy icon label={t('Copy reference', '复制投稿编号')} text={receipt.id}>
                    <CopyIcon size={16} />
                  </Copy>
                </div>
              </div>
              <div className="desk-buttons">
                <button type="button" className="soft" onClick={() => open(true)}>
                  <Search size={16} />
                  {t('Check status', '查询进度')}
                </button>
                <button className="primary" type="button" onClick={() => start()}>
                  <ImagePlus size={17} />
                  {t('Submit another', '继续投稿')}
                </button>
              </div>
              <a className="about-link" href={base + '/'}>
                {t('Back to gallery', '返回图库')}
                <ArrowUpRight size={15} />
              </a>
            </div>
          ) : (
            <form
              key={step}
              className={'submit-layout desk-enter ' + (proof ? 'verify' : '')}
              noValidate
              onSubmit={advance}
            >
              {proof && asset ? (
                <>
                  <div>
                    <div className="desk-heading" tabIndex={-1} data-step>
                      <h2>{t('Gallery preview', '图库预览')}</h2>
                      <External url={meta.paper}>{link}</External>
                    </div>
                    <Proof meta={meta} src={asset.src} showLicense={false} />
                  </div>
                  <fieldset className="desk-form verify-right" disabled={sending}>
                    <div className="desk-heading">
                      <h2>{t('Before you send', '提交前确认')}</h2>
                      <ShieldCheck size={22} />
                    </div>
                    <Fields meta={meta} change={patch} check={checked} mode="license" />
                    <label>
                      {t('Contact email (private)', '联系邮箱（不公开）')}
                      <input
                        className="field"
                        name="email"
                        type="email"
                        maxLength={254}
                        required
                        placeholder="you@university.edu"
                        value={email}
                        onChange={(e) => mail(e.target.value)}
                        aria-invalid={checked && !emailValid}
                      />
                      {checked && !emailValid && (
                        <small className="field-error">
                          {t('Enter a valid email address.', '请填写有效邮箱。')}
                        </small>
                      )}
                    </label>
                    <div>
                      <label className="desk-check">
                        <input
                          type="checkbox"
                          required
                          name="permission"
                          value="yes"
                          checked={consent}
                          onChange={(e) => permit(e.target.checked)}
                          aria-invalid={checked && !consent}
                        />
                        <span>
                          {t(
                            'I have permission to share this figure and the attribution is accurate.',
                            '我有权分享该图，并确认作者与来源信息准确。',
                          )}{' '}
                          <a href={base + '/about/terms/'} target="_blank" rel="noreferrer">
                            {t('Terms of use', '使用条款')}
                            <ArrowUpRight size={13} />
                          </a>
                        </span>
                      </label>
                      {checked && !consent && (
                        <small className="field-error">
                          {t('Confirm permission before sending.', '请先确认授权。')}
                        </small>
                      )}
                    </div>
                    {error && <p role="alert">{error}</p>}
                    <div className="desk-buttons">
                      <button type="button" className="soft" onClick={() => move(false)}>
                        <ArrowLeft size={16} />
                        {t('Edit details', '返回修改')}
                      </button>
                      <button className="primary" disabled={!available || sending}>
                        {sending ? <LoaderCircle size={16} className="spinning" /> : <Send size={16} />}
                        {sending ? t('Submitting…', '提交中…') : t('Submit for review', '提交审核')}
                      </button>
                    </div>
                    <p className="private-note">
                      <LockKeyhole size={15} />
                      {t(
                        'Local preview. Your email stays private and notifications stay on this computer.',
                        '本地预览。邮箱不会公开，通知仅保存在本机。',
                      )}
                    </p>
                  </fieldset>
                </>
              ) : (
                <>
                  <div className="upload-side">
                    <div className="desk-heading" tabIndex={-1} data-step>
                      <h2>{t('Your figure', '你的插图')}</h2>
                      <FigureKind kind={meta.kind} change={(kind) => patch({ kind })} />
                    </div>
                    <UploadArea
                      asset={asset}
                      missing={checked && !asset}
                      checking={inspect}
                      change={(file) => {
                        change(file)
                        permit(false)
                      }}
                    />
                  </div>
                  <div className="desk-form">
                    <div className="desk-heading">
                      <h2>{t('Paper details', '论文信息')}</h2>
                      <PenLine size={19} />
                    </div>
                    <Fields meta={meta} change={patch} mode="details" check={checked} />
                    <div className="desk-buttons">
                      <p className="private-note">
                        <LockKeyhole size={14} />
                        {t('Private until approved', '审核通过前不公开')}
                      </p>
                      <button className="primary" disabled={checking || !available}>
                        {t('Preview figure', '预览插图')}
                        <ArrowRight size={17} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </form>
          )}
        </>
      )}
    </div>
  )
}
