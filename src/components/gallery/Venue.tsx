import {
  Aperture,
  Scan,
  Atom,
  Microscope,
  Binary,
  Satellite,
  Bot,
  GraduationCap,
  RadioTower,
  Recycle,
  TreePine,
  Building2,
  Handshake,
  CircuitBoard,
  BookMarked,
  Film,
  Layers,
  Compass,
  DatabaseZap,
  Telescope,
  ScanSearch,
  BookOpen,
  Box,
  Boxes,
  BrainCircuit,
  ChartSpline,
  Cpu,
  Database,
  FileText,
  Focus,
  Github,
  Globe,
  Hexagon,
  Leaf,
  Network,
  Orbit,
  ScanEye,
  Shapes,
  Speech,
  Waypoints,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import type { CSSProperties } from 'react'
import { PAPER_PALETTE } from '../tools/paper-palette'
import { type Item, kinds } from '../../lib/gallery'
import { useLang } from './shared'

const symbols: Record<string, LucideIcon> = {
  CVPR: Aperture,
  ICCV: ScanEye,
  ECCV: Focus,
  NeurIPS: Network,
  ICLR: Waypoints,
  ICML: ChartSpline,
  AAAI: BrainCircuit,
  arXiv: FileText,
  GitHub: Github,
  SIGGRAPH: Orbit,
  'SIGGRAPH Asia': Boxes,
  ACL: Speech,
  EMNLP: Workflow,
  '3DV': Box,
  ICRA: Cpu,
  IROS: Hexagon,
  WWW: Globe,
  KDD: Database,
  'Nature Machine Intelligence': Leaf,
  TPAMI: BookMarked,
  IJCV: BookOpen,
  TOG: Layers,
  WACV: Scan,
  AFM: Atom,
  'Cell Press': Microscope,
  CSC: Binary,
  GSIS: Satellite,
  'IEEE Robotics and Automation Letters': Bot,
  MIT: GraduationCap,
  TCCN: RadioTower,
  RCR: Recycle,
  STOTEN: TreePine,
  'Habitat International': Building2,
  HRI: Handshake,
  IJCAI: CircuitBoard,
  MM: Film,
  RSS: Compass,
  ICDE: DatabaseZap,
  TIP: Telescope,
  SIGIR: ScanSearch,
}
const colors: Record<string, string> = {
  ...Object.fromEntries(PAPER_PALETTE.map((p) => [p.name, p.color])),
  '3DV': '#326a9e',
  GitHub: '#545965',
  AAAI: '#ca770c',
  ICLR: '#17934d',
  ICML: '#165ac2',
  'Nature Machine Intelligence': '#298767',
}
const fallback = [Shapes, BookOpen, Hexagon, Boxes, Workflow, Globe, Orbit]
const aliases: Record<string, string> = {
  'IEEE Robotics and Automation Letters': 'IEEE RA-L',
  'Nature Machine Intelligence': 'Nat. Mach. Intell.',
  Github: 'GitHub',
}
type Props = { item: Item; filter?: (venue: string) => void; active?: boolean }
function venueStyle(venue: string) {
  const title = Object.hasOwn(aliases, venue) ? aliases[venue] : venue
  const hash = Array.from(venue).reduce((k, ch) => (k * 31 + ch.charCodeAt(0)) >>> 0, 0)
  const Mark = Object.hasOwn(symbols, title)
    ? symbols[title]
    : Object.hasOwn(symbols, venue)
      ? symbols[venue]
      : fallback[hash % fallback.length]
  const shade =
    (Object.hasOwn(colors, title) && colors[title]) ||
    (Object.hasOwn(colors, venue) && colors[venue]) ||
    'hsl(' + (hash % 360) + ' 54% 43%)'
  const style = { '--venue': shade } as CSSProperties
  return {
    style,
    content: (
      <>
        <Mark size={13} aria-hidden />
        {title}
      </>
    ),
  }
}
export function VenueLabel({ venue }: { venue: string }) {
  const { style, content } = venueStyle(venue)
  return (
    <span className="venue" data-tip={venue} style={style}>
      {content}
    </span>
  )
}
export function Venue({ item, filter, active }: Props) {
  const t = useLang()
  const { venue, year } = item
  const { style, content } = venueStyle(venue)
  const hint = active
    ? t('Clear venue filter for ', '取消来源筛选 · ') + venue
    : t('Filter by ', '按来源筛选 · ') + venue
  return (
    <>
      {venue &&
        (filter ? (
          <button
            className="venue"
            data-tip={hint}
            aria-label={hint}
            aria-pressed={!!active}
            style={style}
            onClick={() => filter(venue)}
          >
            {content}
          </button>
        ) : (
          <span className="venue" data-tip={venue} style={style}>
            {content}
          </span>
        ))}
      {year && <span className="pub-year">{year}</span>}
    </>
  )
}
export function Metadata({ item, filter, active }: Props) {
  const t = useLang()
  return (
    <span className="metadata">
      <Venue item={item} filter={filter} active={active} />
      <span>{t(...kinds[item.kind])}</span>
      {item.kind === 'templates' && <span>{item.tags.join(' · ')}</span>}
      {!item.link && <span>{t('Preview only', '仅预览')}</span>}
    </span>
  )
}
