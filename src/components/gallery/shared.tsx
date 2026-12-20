import { useState, useSyncExternalStore, useRef, useEffect, type ReactNode } from 'react'
import { Bookmark, X } from 'lucide-react'
import { picture, type Item } from '../../lib/gallery'
function subscribe(notify: () => void) {
  window.addEventListener('pg-change', notify)
  window.addEventListener('storage', notify)
  return () => {
    window.removeEventListener('pg-change', notify)
    window.removeEventListener('storage', notify)
  }
}
const fallback = new Map<string, string>()
export function read(key: string) {
  if (fallback.has(key)) return fallback.get(key)!
  try {
    return localStorage.getItem('pg.' + key) || ''
  } catch {
    return ''
  }
}
export function store(key: string, value: string) {
  try {
    localStorage.setItem('pg.' + key, value)
  } catch {
    fallback.set(key, value)
  }
  window.dispatchEvent(new Event('pg-change'))
}
export function useSetting(key: string) {
  return useSyncExternalStore(
    subscribe,
    () => read(key),
    () => '',
  )
}
export function useLang() {
  const zh = useSetting('language') === 'zh'
  return (en: string, cn: string) => (zh ? cn : en)
}
// Before hydration a native form could put a private draft in the page URL.
export function useDraftReady() {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return ready
}
export type Shelves = Record<string, string[]>
export function collections(value: string): Shelves {
  try {
    return JSON.parse(value || '{}')
  } catch {
    return {}
  }
}
export function useSaved() {
  return collections(useSetting('saved'))
}
export function setSaved(id: string, folders: string[] | null) {
  const saved = collections(read('saved'))
  if (folders === null) delete saved[id]
  else saved[id] = folders
  store('saved', JSON.stringify(saved))
}
export function Save({ id, label = false }: { id: string; label?: boolean }) {
  const saved = !!useSaved()[id],
    t = useLang()
  const action = saved ? t('Remove from saved', '取消收藏') : t('Save', '收藏')
  return (
    <button
      type="button"
      className={'save ' + (label ? 'soft' : 'icon')}
      data-tip={action}
      aria-label={action}
      aria-pressed={saved}
      onClick={() => {
        setSaved(id, saved ? null : [])
        toast(saved ? t('Removed from saved', '已取消收藏') : t('Saved to your library', '已收藏'))
      }}
    >
      <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
      {label && (saved ? t('Saved', '已收藏') : action)}
    </button>
  )
}
export function toast(text: string) {
  const status =
    document.querySelector<HTMLElement>('dialog[open] .dialog-status') ||
    document.getElementById('status')
  if (!status) return
  status.textContent = text
  status.getAnimations().forEach((a) => a.cancel())
  status.animate(
    [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.86 }, { opacity: 0 }],
    { duration: 2100 },
  )
}
export function Modal({
  name,
  onClose,
  children,
  onArrow,
  wide = '',
}: {
  name: string
  onClose: () => void
  children: ReactNode
  onArrow?: (by: number) => void
  wide?: string
}) {
  const ref = useRef<HTMLDialogElement>(null),
    t = useLang()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector<HTMLInputElement>('[data-focus]')?.focus()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      className={'sheet ' + wide}
      ref={ref}
      aria-label={name}
      onKeyDown={(e) => {
        if (
          (e.target as HTMLElement).closest('dialog') !== ref.current ||
          !onArrow ||
          !['ArrowLeft', 'ArrowRight'].includes(e.key)
        )
          return
        e.preventDefault()
        onArrow(e.key === 'ArrowLeft' ? -1 : 1)
      }}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="sheet-in">
        <div className="spread">
          <h2>{name}</h2>
          <button type="button" className="icon" aria-label={t('Close', '关闭')} onClick={onClose}>
            <X size={21} />
          </button>
        </div>
        {children}
        <div role="status" className="dialog-status" />
      </div>
    </dialog>
  )
}
export function Thumb({
  item,
  big = false,
  eager = false,
}: {
  item: Item
  big?: boolean
  eager?: boolean
}) {
  return (
    <img
      width={item.width}
      height={item.height}
      src={picture(item, big)}
      alt={item.title}
      srcSet={big ? picture(item) + ' 640w, ' + picture(item, true) + ' 1600w' : undefined}
      sizes={big ? '(min-width: 860px) 62vw, 100vw' : undefined}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager && big ? 'high' : 'auto'}
      decoding="async"
    />
  )
}
export function Copy({
  text,
  children,
  label,
  icon = false,
}: {
  text?: string
  children: ReactNode
  label?: string
  icon?: boolean
}) {
  const t = useLang()
  const [manual, select] = useState('')
  const hint = label || (text && text.length < 30 ? text : undefined)
  return (
    <>
      <button
        type="button"
        className={icon ? 'icon' : 'soft'}
        aria-label={hint}
        data-tip={hint}
        onClick={async () => {
          const value = text ?? location.href
          try {
            await navigator.clipboard.writeText(value)
            toast(t('Copied', '已复制'))
          } catch {
            select(value)
          }
        }}
      >
        {children}
      </button>
      {manual && (
        <Modal name={t('Copy text', '复制文字')} wide="copy-manual" onClose={() => select('')}>
          <p>
            {t(
              'Your browser blocked automatic copying. Copy the selected text below.',
              '浏览器未能自动复制，请手动复制下方已选中的内容。',
            )}
          </p>
          <textarea
            data-focus
            readOnly
            value={manual}
            aria-label={t('Text to copy', '待复制内容')}
            onFocus={(e) => e.currentTarget.select()}
            className="field"
            rows={manual.length > 140 ? 7 : 3}
          />
        </Modal>
      )}
    </>
  )
}
