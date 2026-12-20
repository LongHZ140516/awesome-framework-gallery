import { useState, useRef } from 'react'
import { Plus, Minus } from 'lucide-react'
import { Modal, useLang } from './shared'

export default function ImageZoom({
  src,
  title,
  close,
}: {
  src: string
  title: string
  close: () => void
}) {
  const t = useLang()
  const [zoom, scale] = useState(1),
    [pos, pan] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number } | null>(null)
  function adjust(by: number) {
    scale((z) => Math.min(6, Math.max(1, z + by)))
    if (zoom + by <= 1) pan({ x: 0, y: 0 })
  }
  return (
    <Modal wide="zoom" name={title} onClose={close}>
      <div
        className="canvas"
        onWheel={(e) => adjust(e.deltaY > 0 ? -0.25 : 0.25)}
        onDoubleClick={() => adjust(zoom > 1 ? 1 - zoom : 1)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX - pos.x, y: e.clientY - pos.y }
        }}
        onPointerMove={(e) => {
          if (!drag.current || zoom <= 1) return
          const edge = (value: number, max: number) => Math.min(max, Math.max(-max, value))
          pan({
            x: edge(e.clientX - drag.current.x, (e.currentTarget.clientWidth * (zoom - 1)) / 2),
            y: edge(e.clientY - drag.current.y, (e.currentTarget.clientHeight * (zoom - 1)) / 2),
          })
        }}
        onLostPointerCapture={() => (drag.current = null)}
      >
        <img
          draggable={false}
          alt={title}
          src={src}
          style={{ transform: 'translate(' + pos.x + 'px,' + pos.y + 'px) scale(' + zoom + ')' }}
        />
      </div>
      <div className="row zoom-buttons">
        <button
          className="circle"
          type="button"
          disabled={zoom === 1}
          onClick={() => adjust(-0.5)}
          aria-label={t('Zoom out', '缩小')}
        >
          <Minus size={18} />
        </button>
        <button
          className="soft"
          type="button"
          onClick={() => adjust(1 - zoom)}
          aria-label={t('Reset', '复位')}
          data-tip={t('Reset', '复位')}
        >
          {zoom * 100}%
        </button>
        <button
          className="circle"
          type="button"
          disabled={zoom === 6}
          onClick={() => adjust(0.5)}
          aria-label={t('Zoom in', '放大')}
        >
          <Plus size={18} />
        </button>
      </div>
    </Modal>
  )
}
