import { Pipette } from 'lucide-react'
import { Modal, useLang } from './shared'
import { base } from '../../lib/gallery'
import { useState } from 'react'
import { validColor } from '../../lib/colors'

const tones = [
  ['#df5a4e', 'Red', '红'],
  ['#ee9741', 'Orange', '橙'],
  ['#efc743', 'Yellow', '黄'],
  ['#60a96b', 'Green', '绿'],
  ['#46b8b6', 'Teal', '青'],
  ['#5283d2', 'Blue', '蓝'],
  ['#9674c8', 'Purple', '紫'],
  ['#de81a7', 'Pink', '粉'],
]
const colorUrl = (color: string) => base + '/?color=' + color.slice(1) + '#bento-grid'
export function exploreColor(color: string) {
  const event = new CustomEvent('pg-color', { detail: color, cancelable: true })
  if (window.dispatchEvent(event)) location.href = colorUrl(color)
}
export function ColorRow({
  value = '',
  onPick = exploreColor,
}: {
  value?: string
  onPick?: (color: string) => void
}) {
  const t = useLang()
  const [show, open] = useState(false)
  const [draft, edit] = useState('')
  const hex = '#' + draft.trim().replace(/^#/, '').toLowerCase()
  const valid = validColor(hex)
  const pick = t('Choose a custom color', '自选颜色')
  return (
    <div className="color-row">
      <span>{t('Explore by color', '按颜色探索')}</span>
      <div className="color-choices">
        {tones.map(([hex, en, cn]) => (
          <button
            key={hex}
            aria-pressed={value === hex}
            onClick={() => onPick(hex)}
            data-tip={t(en, cn)}
            aria-label={t('Find ' + en.toLowerCase() + ' figures', '查找' + cn + '色插图')}
          >
            <i style={{ background: hex }} />
          </button>
        ))}
        <button
          className="picker-trigger"
          data-tip={pick}
          aria-label={pick}
          onClick={() => {
            edit(value || '#ae4529')
            open(true)
          }}
        >
          <Pipette size={14} />
        </button>
        {show && (
          <Modal name={pick} onClose={() => open(false)} wide="choose-color">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (valid) {
                  open(false)
                  onPick(hex)
                }
              }}
            >
              <label className="tint" style={{ backgroundColor: valid ? hex : 'var(--wash)' }}>
                <input
                  type="color"
                  aria-label={t('Color picker', '取色器')}
                  value={valid ? hex : '#ae4529'}
                  onChange={(e) => edit(e.target.value)}
                />
              </label>
              <input
                className="field"
                data-focus
                placeholder="#AE4529"
                aria-label="HEX"
                maxLength={7}
                value={draft}
                onFocus={(e) => e.target.select()}
                onChange={(e) => edit(e.target.value)}
                aria-invalid={!valid}
              />
              <button className="primary" disabled={!valid}>
                {t('Find figures', '查找插图')}
              </button>
            </form>
          </Modal>
        )}
      </div>
    </div>
  )
}
