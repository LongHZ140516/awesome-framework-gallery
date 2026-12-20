import { computePosition, offset, flip, shift } from '@floating-ui/dom'

// One visual hint for every island. Buttons keep their own accessible labels.
export function bindHints() {
  const hint = document.createElement('div')
  hint.className = 'control-hint'
  hint.setAttribute('aria-hidden', 'true')
  let pending: number | undefined
  let target: HTMLElement | null = null
  function clear() {
    target = null
    window.clearTimeout(pending)
    hint.remove()
  }
  function show(e: PointerEvent | FocusEvent) {
    if ('pointerType' in e && e.pointerType === 'touch') return
    const base =
      e.target instanceof Element
        ? e.target.closest<HTMLElement>('[data-tip],button.icon[aria-label],button.circle[aria-label]')
        : null
    if (
      !base ||
      target === base ||
      base.matches(':disabled') ||
      (e.type === 'focusin' && !base.matches(':focus-visible'))
    )
      return
    const text = base.dataset.tip || base.getAttribute('aria-label')
    if (!text) return
    clear()
    target = base
    pending = window.setTimeout(
      async () => {
        if (!base.isConnected) return clear()
        hint.textContent = text
        hint.style.visibility = 'hidden'
        const container = base.closest('dialog') || document.body
        container.append(hint)
        const { x, y } = await computePosition(base, hint, {
          strategy: 'fixed',
          placement: 'top',
          middleware: [offset(9), flip(), shift({ padding: 9 })],
        })
        if (target === base)
          Object.assign(hint.style, { left: x + 'px', top: y + 'px', visibility: 'visible' })
      },
      e.type === 'focusin' ? 180 : 430,
    )
  }
  function leave(e: PointerEvent | FocusEvent) {
    if (target && (!(e.relatedTarget instanceof Node) || !target.contains(e.relatedTarget))) clear()
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') clear()
  }
  document.addEventListener('pointerover', show)
  document.addEventListener('pointerout', leave)
  document.addEventListener('focusin', show)
  document.addEventListener('focusout', leave)
  document.addEventListener('keydown', key)
  document.addEventListener('pointerdown', clear, true)
  document.addEventListener('scroll', clear, true)
  window.addEventListener('resize', clear)
  return () => {
    clear()
    document.removeEventListener('pointerover', show)
    document.removeEventListener('pointerout', leave)
    document.removeEventListener('focusin', show)
    document.removeEventListener('focusout', leave)
    document.removeEventListener('keydown', key)
    document.removeEventListener('pointerdown', clear, true)
    document.removeEventListener('scroll', clear, true)
    window.removeEventListener('resize', clear)
  }
}
