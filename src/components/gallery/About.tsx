import { useEffect, useId, useState, type ReactNode } from 'react'
import { ArrowRight, type LucideIcon } from 'lucide-react'

export function AboutMast({
  title,
  accent,
  children,
}: {
  title: string
  accent: string
  children: ReactNode
}) {
  return (
    <div className="about-mast">
      <h1>
        {title}
        <em>
          {accent}
          <svg viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M3 13C56 4 119 1 197 5Q135 3 77 12"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              pathLength="1"
            />
          </svg>
        </em>
      </h1>
      <div>{children}</div>
    </div>
  )
}

// Keep deep links shareable without adding a browser history entry on every selection.
export function useSelection(param: string, items: readonly { id: string }[]) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const sync = () => {
      const id = new URL(location.href).searchParams.get(param)
      setIndex(
        Math.max(
          0,
          items.findIndex((item) => item.id === id),
        ),
      )
    }
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [param, items])

  function select(next: number) {
    const url = new URL(location.href)
    url.searchParams.set(param, items[next].id)
    history.replaceState(history.state, '', url)
    setIndex(next)
  }
  return [index, select] as const
}

type IndexProps = {
  title: string
  icon: LucideIcon
  items: { label: string; visual: ReactNode }[]
  index: number
  select: (i: number) => void
}

export function AboutIndex({ title, icon: Icon, items, index, select }: IndexProps) {
  const group = useId()
  return (
    <fieldset className="about-index" aria-label={title}>
      <legend>
        <Icon size={17} />
        {title}
      </legend>
      <div>
        <span
          className="index-marker"
          style={{ transform: 'translateY(' + index * 100 + '%)' }}
          aria-hidden="true"
        />
        {items.map(({ label, visual }, i) => (
          <label key={i}>
            <input
              type="radio"
              className="sr-only"
              name={group}
              value={i}
              checked={index === i}
              onChange={() => select(i)}
            />
            {visual}
            <span>{label}</span>
            <ArrowRight className="index-arrow" size={16} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
