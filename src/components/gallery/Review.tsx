import { useState, useEffect, useRef, type FormEvent } from 'react'
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CornerUpLeft,
  Eye,
  EyeOff,
  Inbox,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Mail,
  PenLine,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  SlidersHorizontal,
} from 'lucide-react'
import { base, kinds } from '../../lib/gallery'
import { AboutMast } from './About'
import {
  api,
  request,
  metadataOf,
  validate,
  focusInvalid,
  Fields,
  Proof,
  FigureView,
  External,
  StatusLabel,
  Offline,
  errorMessage,
  type Entry,
  type Metadata,
  type Decision,
  type Status,
} from './Moderation'
import { useLang, Modal } from './shared'
import Choice from './Choice'
import ResearchPrints from './ResearchPrints'

type Draft = { meta: Metadata; note: string; editing: boolean }
type Filter = 'all' | Status
function Login({ refresh }: { refresh: () => Promise<void> }) {
  const t = useLang()
  const [shown, display] = useState(false),
    [busy, wait] = useState(false),
    [error, report] = useState('')
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const key = String(new FormData(e.currentTarget).get('key')).trim()
    report('')
    wait(true)
    try {
      await request('login', { key })
      await refresh()
    } catch (e) {
      report(
        (e as { status: number }).status === 401
          ? t('That key doesn’t match. Check the local key file.', '密钥不匹配，请核对本地密钥文件。')
          : errorMessage(e, t),
      )
    } finally {
      wait(false)
    }
  }
  return (
    <div className="login-layout desk-enter">
      <div className="inbox-art" aria-hidden="true">
        <ResearchPrints />
        <div className="paper-pocket">
          <span>
            <LockKeyhole size={24} />
          </span>
        </div>
      </div>
      <form className="login-sheet desk-form" onSubmit={login}>
        <div className="desk-heading">
          <h2>{t('Reviewer sign in', '审核员登录')}</h2>
          <KeyRound size={22} />
        </div>
        <label>
          {t('Review key', '审核密钥')}
          <span className="key-entry">
            <input
              className="field"
              name="key"
              required
              type={shown ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder={t('Enter your private key', '输入本地审核密钥')}
              aria-invalid={!!error}
              onChange={() => report('')}
            />
            <button
              type="button"
              className="icon"
              aria-label={shown ? t('Hide key', '隐藏密钥') : t('Show key', '显示密钥')}
              onClick={() => display(!shown)}
            >
              {shown ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
        </label>
        {error && <p role="alert">{error}</p>}
        <p>
          {t('Find the key in your local project folder.', '密钥文件位于本地项目目录。')}
          <code>.local-review/access.txt</code>
        </p>
        <button className="primary" disabled={busy}>
          {t('Sign in', '登录')}
          {busy ? <LoaderCircle className="spinning" size={17} /> : <ArrowRight size={17} />}
        </button>
      </form>
    </div>
  )
}

function Confirm({
  item,
  draft,
  decision,
  close,
  save,
  change,
  expired,
}: {
  item: Entry
  draft: Draft
  decision: Decision
  close: () => void
  save: (row: Entry) => void
  change: (val: Partial<Draft>) => void
  expired: () => void
}) {
  const t = useLang()
  const [error, report] = useState(''),
    [busy, wait] = useState(false),
    [check, verify] = useState(false)
  const approve = decision === 'approved',
    revise = decision === 'returned'
  const [permission, allow] = useState(false)
  const confirmRights = !!item.collected && approve
  const action = approve
    ? t('Publish locally', '本地发布')
    : revise
      ? t('Request changes', '退回补充')
      : t('Reject', '拒绝')
  const title = approve
    ? t('Publish to the local gallery?', '发布到本地图库？')
    : revise
      ? t('Request changes?', '退回补充？')
      : t('Reject this entry?', '拒绝这条记录？')
  async function apply(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    verify(true)
    if ((revise && !draft.note.trim()) || (confirmRights && !permission)) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('dialog [aria-invalid="true"]')?.focus(),
      )
      return
    }
    wait(true)
    report('')
    const note = draft.note.trim()
    const payload = {
      ...(approve ? draft.meta : {}),
      status: decision,
      id: item.id,
      note,
      permission: permission ? 'yes' : '',
    }
    try {
      const { page } = await request<{ page?: string }>('decide', payload)
      save({ ...item, ...(approve ? draft.meta : {}), page, note, status: decision })
    } catch (err) {
      report(errorMessage(err, t))
      wait(false)
      if ((err as { status: number }).status === 401) expired()
    }
  }
  return (
    <Modal
      wide="desk-modal"
      name={title}
      onClose={() => {
        if (!busy) close()
      }}
    >
      <form className="desk-form" onSubmit={apply} noValidate>
        <div className="confirm-mini">
          <img src={api + 'image/' + item.id} alt="" />
          <div>
            <small>{t(...kinds[approve ? draft.meta.kind : item.kind])}</small>
            <b>{approve ? draft.meta.title : item.title}</b>
          </div>
        </div>
        <p>
          {approve
            ? t(
                'This writes the image and final details to the local project and rebuilds the gallery.',
                '图片与核对后的信息会写入本地项目，随后重新构建图库。',
              )
            : revise
              ? t(
                  'The author can see this note with their reference and submit a corrected version.',
                  '投稿者可凭编号查看意见，并重新投稿。',
                )
              : t(
                  'This closes the review. The entry will stay private.',
                  '本次审核将结束，该条目不会公开。',
                )}
        </p>
        <label>
          {item.collected
            ? t('Private review note', '内部审核备注')
            : revise
              ? t('Changes needed (required)', '修改意见（必填）')
              : t('Note to the author (optional)', '给投稿者的备注（选填）')}
          <textarea
            className="field"
            name="note"
            maxLength={1000}
            disabled={busy}
            required={revise}
            data-focus={revise ? '' : undefined}
            aria-invalid={check && revise && !draft.note.trim()}
            value={draft.note}
            onChange={(e) => change({ note: e.target.value })}
          />
          {check && revise && !draft.note.trim() && (
            <small className="field-error">
              {t('Describe what needs to change.', '请说明需要补充的内容。')}
            </small>
          )}
        </label>
        {confirmRights && (
          <div>
            <label className="desk-check">
              <input
                type="checkbox"
                name="permission"
                required
                checked={permission}
                disabled={busy}
                onChange={(e) => allow(e.target.checked)}
                aria-invalid={check && !permission}
              />
              {t(
                'I verified the source and permission to share this preview.',
                '已核对来源并确认有权分享此预览。',
              )}
            </label>
            {check && !permission && (
              <small className="field-error">
                {t('Confirm permission to publish.', '请先确认发布授权。')}
              </small>
            )}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {busy ? (
          <p className="busy-message" role="status">
            <LoaderCircle className="spinning" size={18} />
            {approve
              ? t('Building the local gallery…', '正在重建本地图库…')
              : t('Saving the decision…', '正在保存审核结果…')}
          </p>
        ) : (
          <div className="desk-buttons">
            <button type="button" data-focus={revise ? undefined : ''} className="soft" onClick={close}>
              {t('Cancel', '取消')}
            </button>
            <button className="primary">{action}</button>
          </div>
        )}
      </form>
    </Modal>
  )
}

function Queue({
  entries,
  save,
  expired,
}: {
  entries: Entry[]
  save: (row: Entry) => void
  expired: () => void
}) {
  const t = useLang()
  const initial = entries.find((row) => row.id === location.hash.slice(1))
  const [status, filter] = useState<Filter>(
    initial?.status || (entries.some((row) => row.status === 'pending') ? 'pending' : 'all'),
  )
  const [source, origin] = useState(''),
    [search, query] = useState(''),
    [selected, select] = useState(initial?.id || '')
  const [drafts, setDrafts] = useState<Record<string, Draft>>({}),
    [decision, confirm] = useState<{ id: string; action: Decision }>()
  const [invalid, check] = useState(''),
    [last, record] = useState<Entry>()
  const panel = useRef<HTMLDivElement>(null)
  const tabs: [Filter, string][] = [
    ['pending', t('Pending', '待审核')],
    ['approved', t('Published', '已发布')],
    ['returned', t('Returned', '已退回')],
    ['rejected', t('Rejected', '已拒绝')],
    ['all', t('All', '全部')],
  ]
  const pool = entries.filter(
    (row) =>
      (!source || (source === 'collected') === !!row.collected) &&
      [row.title, row.venue, row.year, row.authors, row.paper, row.id, row.tags, ...kinds[row.kind]]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  const visible = pool.filter((row) => status === 'all' || row.status === status)
  const index = Math.max(
    0,
    visible.findIndex((row) => row.id === selected),
  )
  const item = visible[index]
  const draft =
    item &&
    ((item.status === 'pending' && drafts[item.id]) || {
      meta: metadataOf(item),
      note: '',
      editing: false,
    })
  const label = (row: Entry) =>
    row.collected ? t('Collected', '本地采集') : t('Submission', '用户投稿')
  function change(patch: Partial<Draft>) {
    setDrafts((old) => ({ ...old, [item.id]: { ...draft, ...patch } }))
  }
  function jump(id: string) {
    select(id)
    requestAnimationFrame(() => {
      const target = panel.current
      if (!target) return
      if (matchMedia('(max-width:800px)').matches || target.getBoundingClientRect().top < 68)
        target.scrollIntoView({ block: 'start' })
    })
  }
  function reveal(row: Entry) {
    query('')
    origin('')
    filter(row.status)
    jump(row.id)
  }
  useEffect(() => {
    const follow = () => {
      const target = entries.find((row) => row.id === location.hash.slice(1))
      if (target) {
        confirm(undefined)
        reveal(target)
      }
    }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [entries])
  useEffect(() => {
    if (item) select(item.id)
    const url = new URL(location.href)
    url.hash = item?.id || ''
    history.replaceState(history.state, '', url)
    const list = document.querySelector<HTMLElement>('.inbox-items')
    const active = list?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (list && active) {
      if (active.offsetTop < list.scrollTop) list.scrollTop = active.offsetTop
      else if (active.offsetTop + active.offsetHeight > list.scrollTop + list.clientHeight)
        list.scrollTop = active.offsetTop + active.offsetHeight - list.clientHeight
      if (
        active.offsetLeft < list.scrollLeft ||
        active.offsetLeft + active.offsetWidth > list.scrollLeft + list.clientWidth
      )
        list.scrollLeft = active.offsetLeft
    }
  }, [item?.id])
  const needsLicense = item?.status === 'pending' && item.collected && !item.license
  function decide(next: Decision) {
    const missing = Object.keys(validate(draft.meta, t))
    if (next === 'approved' && missing.length) {
      check(item.id)
      if (!needsLicense || missing.some((field) => field !== 'license')) change({ editing: true })
      focusInvalid()
      return
    }
    check('')
    confirm({ id: item.id, action: next })
  }
  function complete(row: Entry) {
    confirm(undefined)
    setDrafts((old) => {
      const copy = { ...old }
      delete copy[row.id]
      return copy
    })
    record(row)
    save(row)
    const pending = [...visible.slice(index + 1), ...visible.slice(0, index)].find(
      (other) => other.status === 'pending',
    )
    jump(pending?.id || row.id)
  }
  const pending = item?.status === 'pending'
  return (
    <>
      <div className="inbox-tabs" role="group" aria-label={t('Review status', '审核状态')}>
        {tabs.map(([key, title]) => (
          <button
            key={key}
            type="button"
            aria-pressed={status === key}
            onClick={() => {
              filter(key)
              select('')
            }}
          >
            {title}
            <span>{pool.filter((i) => key === 'all' || i.status === key).length}</span>
          </button>
        ))}
      </div>
      <div className="review-layout">
        <aside className="inbox-list">
          <div className="queue-tools">
            <label>
              <Search size={16} />
              <input
                placeholder={t('Search inbox', '搜索投稿')}
                aria-label={t('Search inbox', '搜索投稿')}
                value={search}
                onChange={(e) => query(e.target.value)}
              />
              {search && (
                <button
                  className="icon"
                  type="button"
                  aria-label={t('Clear search', '清空搜索')}
                  onClick={() => query('')}
                >
                  <X size={14} />
                </button>
              )}
            </label>
            <Choice
              icon={SlidersHorizontal}
              label={t('Source', '来源')}
              value={source}
              options={[
                ['', t('All sources', '全部来源')],
                ['collected', t('Collected', '采集')],
                ['submitted', t('Submitted', '投稿')],
              ]}
              onChange={origin}
            />
          </div>
          <div
            className="inbox-items"
            onKeyDown={(e) => {
              if (e.altKey || e.ctrlKey || e.metaKey) return
              const direction = ['ArrowDown', 'ArrowRight'].includes(e.key)
                ? 1
                : ['ArrowUp', 'ArrowLeft'].includes(e.key)
                  ? -1
                  : 0
              if (!direction) return
              e.preventDefault()
              const row = (e.target as HTMLElement).closest('button')
              const target = direction > 0 ? row?.nextElementSibling : row?.previousElementSibling
              if (target instanceof HTMLButtonElement) {
                target.focus({ preventScroll: true })
                target.click()
              }
            }}
          >
            {visible.map((row) => (
              <button
                key={row.id}
                type="button"
                aria-pressed={item?.id === row.id}
                onClick={() => jump(row.id)}
              >
                <img src={api + 'image/' + row.id} width={72} height={56} loading="lazy" alt="" />
                <span>
                  <small>
                    <i className={'queue-dot ' + row.status} />
                    {label(row)} ·{' '}
                    {new Date(row.time).toLocaleDateString(t('en-US', 'zh-CN'), {
                      month: 'short',
                      day: 'numeric',
                    })}
                    {drafts[row.id] && <PenLine aria-label={t('Draft', '暂存修改')} size={12} />}
                  </small>
                  <b>{row.title}</b>
                  <small>{t(...kinds[row.kind])}</small>
                </span>
              </button>
            ))}
          </div>
        </aside>
        <div ref={panel} className="review-panel">
          {last && (
            <div role="status" className="last-action desk-enter">
              <StatusLabel status={last.status} />
              <button type="button" onClick={() => reveal(last)}>
                {last.title}
              </button>
              {last.page && <a href={last.page}>{t('View', '查看')}</a>}
              <button
                className="icon"
                type="button"
                onClick={() => record(undefined)}
                aria-label={t('Dismiss', '关闭')}
              >
                <X size={14} />
              </button>
            </div>
          )}
          {!item ? (
            <div className="desk-empty">
              <Inbox size={34} />
              <h2>
                {!entries.length
                  ? t('Your inbox is empty', '暂无投稿')
                  : search || source
                    ? t('No matching entries', '没有匹配的记录')
                    : status === 'pending'
                      ? t('All caught up', '待审内容已处理完')
                      : t('No entries here', '此状态下暂无记录')}
              </h2>
              {entries.length ? (
                <button
                  type="button"
                  className="soft"
                  onClick={() => {
                    query('')
                    origin('')
                    filter('all')
                  }}
                >
                  {t('Show all entries', '显示全部记录')}
                </button>
              ) : (
                <a href={base + '/submit/'} className="about-link">
                  {t('Submit a figure', '投稿插图')}
                  <ArrowRight size={16} />
                </a>
              )}
            </div>
          ) : (
            <div className="desk-enter" key={item.id + item.status}>
              <div className="desk-heading">
                <StatusLabel status={item.status} />
                <div className="queue-pager">
                  <button
                    type="button"
                    className="icon"
                    aria-label={t('Previous entry', '上一条')}
                    disabled={index === 0}
                    onClick={() => jump(visible[index - 1].id)}
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <span>
                    {index + 1} / {visible.length}
                  </span>
                  <button
                    type="button"
                    className="icon"
                    aria-label={t('Next entry', '下一条')}
                    disabled={index === visible.length - 1}
                    onClick={() => jump(visible[index + 1].id)}
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
                {pending && (
                  <button
                    type="button"
                    className="soft"
                    onClick={() => {
                      check('')
                      change({ editing: !draft.editing })
                      if (!draft.editing)
                        requestAnimationFrame(() =>
                          panel.current
                            ?.querySelector('.edit-metadata')
                            ?.scrollIntoView({ block: 'nearest' }),
                        )
                    }}
                  >
                    {draft.editing ? (
                      <>
                        <Eye size={15} />
                        {t('Preview', '返回预览')}
                      </>
                    ) : (
                      <>
                        <PenLine size={15} />
                        {t('Edit details', '编辑资料')}
                      </>
                    )}
                  </button>
                )}
              </div>
              {draft.editing ? (
                <FigureView src={api + 'image/' + item.id} title={item.title} />
              ) : (
                <Proof showLicense={!needsLicense} meta={draft.meta} src={api + 'image/' + item.id} />
              )}
              <div className="review-source">
                {item.email ? (
                  <span>
                    <Mail size={14} />
                    {item.email}
                  </span>
                ) : (
                  <span>{label(item)}</span>
                )}
                {item.preview && item.preview !== item.paper && (
                  <External url={item.preview}>
                    {item.figure ? 'Fig. ' + item.figure : t('Screenshot source', '截图来源')}
                  </External>
                )}
                <External url={item.paper}>{t('Original source', '原始来源')}</External>
                {item.paper !== draft.meta.paper && (
                  <External url={draft.meta.paper}>{t('Edited link', '修改后链接')}</External>
                )}
              </div>
              {pending ? (
                <>
                  {draft.editing && (
                    <div className="edit-metadata desk-enter">
                      <div className="desk-heading">
                        <h3>{t('Edit details', '修改资料')}</h3>
                        <button
                          type="button"
                          className="about-link"
                          onClick={() => {
                            check('')
                            change({ meta: metadataOf(item) })
                          }}
                        >
                          {t('Reset fields', '恢复原始信息')}
                        </button>
                      </div>
                      <Fields
                        mode="edit"
                        meta={draft.meta}
                        check={invalid === item.id}
                        change={(patch) => change({ meta: { ...draft.meta, ...patch } })}
                      />
                      <button
                        className="about-link"
                        type="button"
                        onClick={() => {
                          change({ editing: false })
                          check('')
                          jump(item.id)
                        }}
                      >
                        <Eye size={15} />
                        {t('Preview changes', '预览修改')}
                      </button>
                      <small>
                        {t(
                          'Edits stay in this tab until approval or sign out.',
                          '修改仅暂存在当前页面，批准后才会写入，退出后清除。',
                        )}
                      </small>
                    </div>
                  )}
                  {needsLicense && !draft.editing && (
                    <div className="quick-license">
                      <Fields
                        mode="license"
                        meta={draft.meta}
                        check={invalid === item.id}
                        change={(patch) => change({ meta: { ...draft.meta, ...patch } })}
                      />
                    </div>
                  )}
                  <div className="review-actions">
                    <button type="button" className="soft negative" onClick={() => decide('rejected')}>
                      <X size={16} />
                      {t('Reject', '拒绝')}
                    </button>
                    {!item.collected && (
                      <button type="button" className="soft" onClick={() => decide('returned')}>
                        <CornerUpLeft size={16} />
                        {t('Request changes', '退回补充')}
                      </button>
                    )}
                    <button type="button" className="primary" onClick={() => decide('approved')}>
                      <Check size={17} />
                      {t('Approve', '批准发布')}
                    </button>
                  </div>
                  {decision?.id === item.id && (
                    <Confirm
                      item={item}
                      draft={draft}
                      decision={decision.action}
                      change={change}
                      save={complete}
                      close={() => confirm(undefined)}
                      expired={expired}
                    />
                  )}
                </>
              ) : (
                <div className="review-outcome">
                  {item.note && <p>{item.note}</p>}
                  {item.page && (
                    <a href={item.page} className="about-link">
                      {t('Open in gallery', '在图库中查看')}
                      <ArrowRight size={15} />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default function Review() {
  const t = useLang()
  const [entries, set] = useState<Entry[]>(),
    [loading, wait] = useState(true),
    [available, service] = useState(true),
    [error, report] = useState('')
  function expired() {
    set(undefined)
    report(t('Please sign in again.', '请重新登录。'))
  }
  async function refresh() {
    wait(true)
    report('')
    try {
      set(await request<Entry[]>('queue'))
      service(true)
    } catch (e) {
      if ((e as { status: number }).status === 401) {
        set(undefined)
        service(true)
      } else if (!entries) service(false)
      else report(errorMessage(e, t))
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    refresh()
  }, [])
  async function logout() {
    wait(true)
    try {
      await request('logout', {})
      set(undefined)
      report('')
      history.replaceState(null, '', location.pathname)
    } catch (e) {
      if ((e as { status: number }).status === 401) expired()
      else report(errorMessage(e, t))
    } finally {
      wait(false)
    }
  }
  return (
    <div className={'wrap about-page workbench review-desk' + (entries ? ' signed-in' : '')}>
      <AboutMast title={t('Review ', '审核')} accent={t('inbox', '收件箱')}>
        {entries ? (
          <>
            <p className="private-note">
              <LockKeyhole size={15} />
              {t('Local review · Notifications stay on this computer.', '本地审核 · 通知仅保存在本机。')}
            </p>
            <div className="desk-buttons">
              <button type="button" className="soft" disabled={loading} onClick={refresh}>
                <RefreshCw size={15} className={loading ? 'spinning' : ''} />
                {t('Refresh', '刷新')}
              </button>
              <button type="button" className="soft" disabled={loading} onClick={logout}>
                <LogOut size={15} />
                {t('Sign out', '退出')}
              </button>
            </div>
          </>
        ) : (
          <>
            <p>
              {t(
                'Review submissions and locally collected resources before they appear in Paper Gallery.',
                '在收录到 Paper Gallery 之前，核对投稿与本地采集的资源。',
              )}
            </p>
            <div className="private-note">
              <ShieldCheck size={16} />
              {t('Private access · Local review only', '仅审核员可访问 · 仅在本机处理')}
            </div>
          </>
        )}
      </AboutMast>
      {error && <p role="alert">{error}</p>}
      {!available ? (
        <Offline retry={refresh} />
      ) : entries ? (
        <Queue
          entries={entries}
          save={(row) =>
            set((existing) => existing?.map((value) => (value.id === row.id ? row : value)))
          }
          expired={expired}
        />
      ) : loading ? (
        <div className="desk-empty" role="status">
          <LoaderCircle className="spinning" />
          {t('Opening inbox…', '正在打开收件箱…')}
        </div>
      ) : (
        <Login refresh={refresh} />
      )}
    </div>
  )
}
