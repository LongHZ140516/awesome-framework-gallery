import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { autoUpdate, computePosition, offset, flip, shift, size, hide } from '@floating-ui/dom'
import { Check, ChevronDown, Search, X, type LucideIcon } from 'lucide-react'
import { useLang } from './shared'

type Props = {
  label: string
  value: string
  options: string[][]
  icon: LucideIcon
  onChange: (value: string) => void
  name?: string
  render?: (key: string, label: string) => ReactNode
}

export default function Choice({ label, value, options, icon: Icon, onChange, name, render }: Props) {
  const t = useLang(),
    id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [open, toggle] = useState(false),
    [query, filter] = useState(''),
    [index, highlight] = useState(0)
  const selected = options.findIndex(([key]) => key === value)
  const searchable = options.length > 10
  const rows = query.trim()
    ? options.filter(([, text]) => text.toLowerCase().includes(query.trim().toLowerCase()))
    : options
  const active = Math.max(0, Math.min(rows.length - 1, index))
  const text = options[selected]?.[1] || label
  const current = rows.length ? id + '-' + active : undefined

  function expand() {
    filter('')
    highlight(Math.max(0, selected))
    toggle(true)
  }
  function dismiss() {
    toggle(false)
    button.current?.focus({ preventScroll: true })
  }
  function choose(key: string) {
    dismiss()
    onChange(key)
  }
  function navigate(e: KeyboardEvent) {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Tab') {
      dismiss()
      return
    }
    if (e.key === 'Escape') {
      e.stopPropagation()
      e.preventDefault()
      dismiss()
      return
    }
    if (e.key === 'Enter' || (e.key === ' ' && e.target !== search.current)) {
      e.preventDefault()
      if (rows[active]) choose(rows[active][0])
      return
    }
    if (!rows.length) return
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      if (e.target === search.current && ['Home', 'End'].includes(e.key)) return
      e.preventDefault()
      const target =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? rows.length - 1
            : (active + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length
      highlight(target)
    } else if (
      e.target !== search.current &&
      e.key.length === 1 &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      if (search.current) {
        e.preventDefault()
        search.current.focus()
        filter(e.key)
        highlight(0)
      } else {
        const next = rows.findIndex(
          ([, text], i) => i > active && text.toLowerCase().startsWith(e.key.toLowerCase()),
        )
        const first = rows.findIndex(([, text]) => text.toLowerCase().startsWith(e.key.toLowerCase()))
        if (first >= 0) highlight(next >= 0 ? next : first)
      }
    }
  }
  useEffect(() => {
    if (!open) return
    const reference = button.current!,
      panel = popup.current!
    let alive = true
    function outside(e: Event) {
      if (!reference.contains(e.target as Node) && !panel.contains(e.target as Node)) toggle(false)
    }
    const cleanup = autoUpdate(reference, panel, async () => {
      const { x, y, placement, middlewareData } = await computePosition(reference, panel, {
        placement: 'bottom-start',
        strategy: 'fixed',
        middleware: [
          offset(7),
          flip({ padding: 10 }),
          shift({ padding: 10 }),
          size({
            padding: 10,
            apply({ availableHeight, rects }) {
              panel.style.setProperty('--room', Math.max(0, availableHeight) + 'px')
              panel.style.minWidth = 'min(calc(100vw - 20px),' + rects.reference.width + 'px)'
            },
          }),
          hide(),
        ],
      })
      if (!alive) return
      if (middlewareData.hide?.referenceHidden) {
        toggle(false)
        return
      }
      panel.dataset.side = placement.split('-')[0]
      Object.assign(panel.style, { left: x + 'px', top: y + 'px', visibility: 'visible' })
      if (!panel.contains(document.activeElement) && document.activeElement === reference) {
        if (search.current && matchMedia('(pointer:fine)').matches)
          search.current.focus({ preventScroll: true })
        else list.current?.focus({ preventScroll: true })
      }
    })
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside, true)
    return () => {
      alive = false
      cleanup()
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside, true)
    }
  }, [open])
  useEffect(() => {
    if (!open) return
    const viewport = list.current!,
      option = viewport.children[active] as HTMLElement | undefined
    if (!option) return
    const pos = option.offsetTop,
      end = pos + option.offsetHeight
    if (pos < viewport.scrollTop) viewport.scrollTop = pos
    if (end > viewport.scrollTop + viewport.clientHeight)
      viewport.scrollTop = end - viewport.clientHeight
  }, [active, open, query])
  return (
    <>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        type="button"
        className="field choice"
        ref={button}
        aria-label={text === label ? label : label + ' · ' + text}
        aria-haspopup="listbox"
        aria-controls={open ? id : undefined}
        aria-expanded={open}
        data-picked={!!value && !name}
        onKeyDown={(e) => {
          if (open) {
            navigate(e)
            return
          }
          if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault()
            expand()
          }
        }}
        onClick={() => (open ? dismiss() : expand())}
      >
        <Icon size={16} />
        <span>{text}</span>
        <ChevronDown size={15} />
      </button>
      {open &&
        createPortal(
          <div ref={popup} className="choice-panel" onKeyDown={navigate}>
            {searchable && (
              <div className="choice-search">
                <Search size={16} />
                <input
                  ref={search}
                  role="combobox"
                  aria-expanded="true"
                  aria-label={label}
                  aria-controls={id}
                  aria-activedescendant={current}
                  autoComplete="off"
                  placeholder={t('Search options…', '搜索选项…')}
                  value={query}
                  onChange={(e) => {
                    filter(e.target.value)
                    highlight(0)
                  }}
                />
                {query ? (
                  <button
                    type="button"
                    className="icon"
                    aria-label={t('Clear search', '清除搜索')}
                    onClick={() => {
                      filter('')
                      highlight(0)
                      search.current?.focus()
                    }}
                  >
                    <X size={15} />
                  </button>
                ) : (
                  <small>{options.length - 1}</small>
                )}
              </div>
            )}
            <div
              ref={list}
              id={id}
              className="choice-list"
              role="listbox"
              tabIndex={-1}
              aria-label={label}
              aria-activedescendant={current}
            >
              {rows.map(([key, text], i) => (
                <div
                  key={key}
                  id={id + '-' + i}
                  role="option"
                  className="choice-option"
                  aria-selected={key === value}
                  data-active={active === i}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(key)}
                >
                  {render ? render(key, text) : <span>{text}</span>}
                  {key === value && <Check size={16} aria-hidden />}
                </div>
              ))}
              {!rows.length && <p role="status">{t('No matching options', '没有匹配的选项')}</p>}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
