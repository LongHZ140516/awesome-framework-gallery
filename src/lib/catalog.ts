import { readFileSync } from 'node:fs'
import type { Paper, Item } from './gallery'
export const papers: Paper[] = JSON.parse(readFileSync('.gallery/catalog.json', 'utf8'))
export function card({
  id,
  kind,
  title,
  tags,
  authors,
  year,
  venue,
  license,
  key,
  width,
  height,
  link,
  palette,
  added,
}: Item): Item {
  return {
    id,
    kind,
    title,
    tags,
    authors,
    year,
    venue,
    license,
    key,
    width,
    height,
    link,
    palette,
    added,
  }
}
export const index = papers.map(card)
