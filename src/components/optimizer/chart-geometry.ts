import type { SavingsCurve } from '@/domain/results'
import { formatCentsPerDollar, formatSGD } from '@/lib/format'

/*
 * The savings chart's maths, kept free of React so it can be tested: the scale from dollars to
 * pixels, round tick values, and where the direct labels go. All sizes are in SVG pixels.
 */

export interface Padding {
  top: number
  right: number
  bottom: number
  left: number
}

export interface Plot {
  left: number
  right: number
  top: number
  bottom: number
  width: number
  height: number
}

export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

export interface ChartScale {
  width: number
  height: number
  plot: Plot
  /** Text size in px for labels at this chart width. */
  fontSize: number
  /** Total contribution (dollars) at the right edge of the plot. */
  xMax: number
  /** Tax saved (dollars) at the top edge of the plot. */
  yMax: number
  /** Contribution in dollars to an x coordinate. */
  x: (contribution: number) => number
  /** Tax saved in dollars to a y coordinate. */
  y: (taxSaved: number) => number
}

export interface PlacedLabel {
  text: string
  /** Where the text starts (`anchor: 'start'`) or ends (`'end'`), and its baseline. */
  labelX: number
  labelY: number
  anchor: 'start' | 'end'
  /** Space the text takes up, for keeping labels apart. */
  box: Box
}

/** A station on the route; its label is null when there is no clear room for one. */
export interface Station {
  dotX: number
  dotY: number
  label: PlacedLabel | null
}

/** Where savings stop: the end bar's position and, room allowing, its label. */
export interface EndMark {
  x: number
  y: number
  label: PlacedLabel | null
}

export interface AxisText {
  text: string
  x: number
  y: number
  anchor: 'start' | 'middle' | 'end'
  box: Box
}

/** A tick label with the dollar value it stands for (its text can repeat on a small curve). */
export interface AxisTick extends AxisText {
  value: number
}

export interface AxisLayout {
  yTitle: AxisText
  xTitle: AxisText
  yTicks: (AxisTick & { gridY: number })[]
  xTicks: AxisTick[]
}

const COMPACT_BELOW = 480

/** Room for axis labels and titles around the plot; tighter on a phone. */
function chartPadding(width: number): Padding {
  return width < COMPACT_BELOW
    ? { top: 32, right: 16, bottom: 48, left: 48 }
    : { top: 36, right: 20, bottom: 52, left: 56 }
}

/**
 * Maps a savings curve onto a `width` x `height` chart: contribution 0 sits on the left edge of
 * the plot, the largest contribution on the right edge; no tax saved sits on the bottom edge, the
 * largest saving on the top edge.
 */
export function scale(
  curve: SavingsCurve,
  width: number,
  height: number,
  padding: Padding = chartPadding(width),
): ChartScale {
  const plot: Plot = {
    left: padding.left,
    right: Math.max(padding.left, width - padding.right),
    top: padding.top,
    bottom: Math.max(padding.top, height - padding.bottom),
    width: 0,
    height: 0,
  }
  plot.width = plot.right - plot.left
  plot.height = plot.bottom - plot.top

  const xMax = curve.maxContribution
  const yMax = Math.max(0, ...curve.points.map((p) => p.taxSaved))

  return {
    width,
    height,
    plot,
    fontSize: width < COMPACT_BELOW ? 12 : 13,
    xMax,
    yMax,
    x: (contribution) => (xMax > 0 ? plot.left + (contribution / xMax) * plot.width : plot.left),
    y: (taxSaved) => (yMax > 0 ? plot.bottom - (taxSaved / yMax) * plot.height : plot.bottom),
  }
}

/** A few round values from 0 up to (at most) `max`: 31,300 gives 0, 10k, 20k, 30k. */
export function niceTicks(max: number, target = 4): number[] {
  if (!(max > 0)) return [0]
  const raw = max / target
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step =
    [1, 2, 5, 10].map((m) => m * magnitude).find((candidate) => candidate >= raw) ?? 10 * magnitude
  const ticks: number[] = []
  for (let i = 0; i * step <= max + 1e-9; i++) ticks.push(Math.round(i * step * 1e6) / 1e6)
  return ticks
}

/** Axis tick text: `$500`, `$2.5k`, `$10k`. */
export function formatTick(value: number): string {
  if (value >= 1_000) return `$${Number((value / 1_000).toFixed(1))}k`
  return `$${Math.round(value)}`
}

/** `x,y x,y …` for an SVG polyline: the solid route up to where savings stop, then the tail. */
export function routePoints(
  curve: SavingsCurve,
  s: ChartScale,
): { solid: string; tail: string | null } {
  const end = curve.noMoreSavingsAt
  const at = (contribution: number, taxSaved: number) => `${s.x(contribution)},${s.y(taxSaved)}`
  if (end === null) {
    return { solid: curve.points.map((p) => at(p.contribution, p.taxSaved)).join(' '), tail: null }
  }
  const useful = curve.points.filter((p) => p.contribution <= end)
  const last = useful.at(-1)
  if (!last) return { solid: '', tail: null }
  return {
    solid: useful.map((p) => at(p.contribution, p.taxSaved)).join(' '),
    tail: `${at(last.contribution, last.taxSaved)} ${at(curve.maxContribution, last.taxSaved)}`,
  }
}

/*
 * Rough width of text in the page font (Plus Jakarta Sans, proportional figures), in em per
 * character: a little over what Chrome draws, plus a few pixels of slack. Measured in Chrome on the
 * built page over eight incomes at five widths, and again on labels heavy with the font's wide "0"
 * ("From $20,000: 20¢ per $1", "No more savings beyond $40,000"):
 *   - station labels (500 weight): 0.435 to 0.523 em, so 0.53;
 *   - axis titles (500 weight, no digits): 0.435 to 0.508 em, so 0.51 (not the station labels'
 *     figure: a wider "Tax saved" box would push the end label off the narrowest, 320 px, chart);
 *   - the end label (400 weight, more wide letters such as m and w): 0.529 to 0.544 em, so 0.55 (a
 *     wider estimate stops the label fitting on the narrowest, 320 px, chart);
 *   - tick labels (400 weight, tabular figures): 0.598 to 0.624 em, so 0.64.
 */
export const LABEL_EM = 0.53
export const AXIS_EM = 0.51
export const END_LABEL_EM = 0.55
export const TICK_EM = 0.64
const LABEL_SLACK = 6
const AXIS_FONT = 12
const DOT_RADIUS = 9
/** Half the height of the end bar, which the chart draws too. */
export const BAR_HALF_HEIGHT = 14
const BAR_HALF_WIDTH = 4
/** Half the 6 px route stroke plus air; the 2 px tail needs less. */
const ROUTE_CLEARANCE = 7
const TAIL_CLEARANCE = 5

/** The space `text` is allowed in a chart: its estimated width in px, `em` per character. */
export function textWidth(text: string, fontSize: number, em = LABEL_EM): number {
  return text.length * fontSize * em + LABEL_SLACK
}

function boxFor(
  anchor: 'start' | 'middle' | 'end',
  x: number,
  baseline: number,
  width: number,
  fontSize: number,
): Box {
  const left = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2
  return { left, right: left + width, top: baseline - fontSize, bottom: baseline + 4 }
}

function barBox(x: number, y: number): Box {
  return { left: x - BAR_HALF_WIDTH, right: x + BAR_HALF_WIDTH, top: y - BAR_HALF_HEIGHT, bottom: y + BAR_HALF_HEIGHT }
}

function dotBox(x: number, y: number): Box {
  return { left: x - DOT_RADIUS, right: x + DOT_RADIUS, top: y - DOT_RADIUS, bottom: y + DOT_RADIUS }
}

function overlaps(a: Box, b: Box, gap = 2): boolean {
  return a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap
}

function grow(box: Box, by: number): Box {
  return { left: box.left - by, right: box.right + by, top: box.top - by, bottom: box.bottom + by }
}

/** Whether the straight segment crosses the box (Liang-Barsky clipping). */
function segmentHitsBox(x0: number, y0: number, x1: number, y1: number, box: Box): boolean {
  const dx = x1 - x0
  const dy = y1 - y0
  const p = [-dx, dx, -dy, dy]
  const q = [x0 - box.left, box.right - x0, y0 - box.top, box.bottom - y0]
  let enter = 0
  let leave = 1
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return false
      continue
    }
    const t = q[i] / p[i]
    if (p[i] < 0) {
      if (t > leave) return false
      enter = Math.max(enter, t)
    } else {
      if (t < enter) return false
      leave = Math.min(leave, t)
    }
  }
  return true
}

/** The axis titles and tick labels, with the space each takes, so other text can keep clear. */
export function axisLayout(s: ChartScale): AxisLayout {
  const { plot } = s
  const at = (
    text: string,
    anchor: AxisText['anchor'],
    x: number,
    y: number,
    em = AXIS_EM,
  ): AxisText => ({ text, x, y, anchor, box: boxFor(anchor, x, y, textWidth(text, AXIS_FONT, em), AXIS_FONT) })

  const yTicks = niceTicks(s.yMax, 3).map((value) => ({
    ...at(formatTick(value), 'end', plot.left - 14, s.y(value) + 4, TICK_EM),
    value,
    gridY: s.y(value),
  }))
  const xTicks = niceTicks(s.xMax).map((value) => ({
    ...at(formatTick(value), 'middle', s.x(value), plot.bottom + 20, TICK_EM),
    value,
  }))
  return {
    yTitle: at('Tax saved', 'start', plot.left, 16),
    xTitle: at('Contribution', 'end', plot.right, s.height - 6),
    yTicks,
    xTicks,
  }
}

interface Placer {
  /** Whether `box` sits inside the plot area, clear of everything already drawn. */
  fits: (box: Box) => boolean
  /** Remember a box so later labels keep clear of it. */
  take: (box: Box) => void
}

function placer(curve: SavingsCurve, s: ChartScale, axis: AxisLayout): Placer {
  const taken: Box[] = [axis.yTitle.box, axis.xTitle.box, ...axis.yTicks.map((t) => t.box), ...axis.xTicks.map((t) => t.box)]

  // The route and its dashed tail as pixel segments, to keep text off the line.
  const route: { x0: number; y0: number; x1: number; y1: number; clearance: number }[] = []
  const end = curve.noMoreSavingsAt
  const pts = curve.points.map((p) => ({ x: s.x(p.contribution), y: s.y(p.taxSaved), c: p.contribution }))
  for (let i = 1; i < pts.length; i++) {
    const tail = end !== null && pts[i - 1].c >= end
    route.push({
      x0: pts[i - 1].x,
      y0: pts[i - 1].y,
      x1: pts[i].x,
      y1: pts[i].y,
      clearance: tail ? TAIL_CLEARANCE : ROUTE_CLEARANCE,
    })
  }

  return {
    fits: (box) =>
      box.left >= s.plot.left - 2 &&
      box.right <= s.width - 4 &&
      box.top >= 0 &&
      box.bottom <= s.plot.bottom + 2 &&
      !taken.some((other) => overlaps(box, other)) &&
      !route.some((seg) => segmentHitsBox(seg.x0, seg.y0, seg.x1, seg.y1, grow(box, seg.clearance))),
    take: (box) => {
      taken.push(box)
    },
  }
}

/** A label further from its dot than this would read as belonging to something else. */
const MAX_LABEL_COST = 110

interface Candidate {
  text: string
  anchor: 'start' | 'end'
  x: number
  baseline: number
  /** How far this spot is from the label's ideal one; nearer spots are tried first. */
  cost: number
}

/** The first candidate that fits, as a placed label; null when none does. */
function firstThatFits(
  candidates: Candidate[],
  s: ChartScale,
  fits: Placer['fits'],
  em = LABEL_EM,
): PlacedLabel | null {
  for (const { text, anchor, x, baseline } of [...candidates]
    .filter((c) => c.cost <= MAX_LABEL_COST)
    .sort((a, b) => a.cost - b.cost)) {
    const box = boxFor(anchor, x, baseline, textWidth(text, s.fontSize, em), s.fontSize)
    if (fits(box)) return { text, labelX: x, labelY: baseline, anchor, box }
  }
  return null
}

/**
 * The bar across the line where savings stop, with "No more savings beyond $X" beside it: above
 * the dashed tail when there is room, otherwise below it. Null when savings never stop. The
 * label is dropped, not squeezed in, if no spot is clear (the segment list says the same).
 */
export function endMark(curve: SavingsCurve, s: ChartScale, axis = axisLayout(s)): EndMark | null {
  const end = curve.noMoreSavingsAt
  if (end === null) return null
  const point = curve.points.find((p) => p.contribution === end)
  if (!point) return null

  const x = s.x(end)
  const y = s.y(point.taxSaved)
  const text = `No more savings beyond ${formatSGD(end)}`
  const width = textWidth(text, s.fontSize, END_LABEL_EM)
  const fs = s.fontSize
  // Pull a label that would run off the right edge back in, keeping it clear of the bar.
  const startAt = (preferred: number) => Math.min(preferred, s.width - 4 - width)

  const { fits } = placer(curve, s, axis)
  const bar = barBox(x, y)
  const candidates: Candidate[] = [
    { text, anchor: 'start', x: startAt(x + 10), baseline: y - 8, cost: 0 },
    { text, anchor: 'start', x: startAt(x - BAR_HALF_WIDTH), baseline: y - BAR_HALF_HEIGHT - 6, cost: 1 },
    { text, anchor: 'start', x: startAt(x + 10), baseline: y + fs + 8, cost: 2 },
    { text, anchor: 'start', x: startAt(x - BAR_HALF_WIDTH), baseline: y + BAR_HALF_HEIGHT + fs + 6, cost: 3 },
  ]
  const label = firstThatFits(candidates, s, (box) => fits(box) && !overlaps(box, bar), END_LABEL_EM)
  return { x, y, label }
}

/**
 * The station dots, and a label for each segment that saves tax: "From $20,000: 7¢ per $1". The
 * route rises to the right, so the room under it and above-left of it is usually free. Each
 * label tries below-right of its dot, then above-left, then further out and finally with "From"
 * dropped; it is placed only where it clears the route, the end bar, the dots, the axis text and
 * the labels already placed, and is left off (the segment list has it) when nothing fits.
 */
export function stationLabels(
  curve: SavingsCurve,
  s: ChartScale,
  axis: AxisLayout = axisLayout(s),
  mark: EndMark | null = endMark(curve, s, axis),
): Station[] {
  const { fits, take } = placer(curve, s, axis)

  const stations = curve.segments
    .filter((segment) => segment.savingPerDollar > 0)
    .flatMap((segment) => {
      const point = curve.points.find((p) => p.contribution === segment.from)
      return point ? [{ segment, dotX: s.x(point.contribution), dotY: s.y(point.taxSaved) }] : []
    })

  if (mark) {
    take(barBox(mark.x, mark.y))
    if (mark.label) take(mark.label.box)
  }
  for (const { dotX, dotY } of stations) take(dotBox(dotX, dotY))

  const fs = s.fontSize
  const bottomLimit = s.plot.bottom - 8
  const slides = [0, 6, 12, 20, 30, 45, 65, 90, 120, 160, 200]
  // Longest segments first: when two stations are a few pixels apart, the one that matters keeps
  // its label and the sliver loses it.
  const byLength = stations.map((_, index) => index).sort(
    (a, b) =>
      stations[b].segment.to - stations[b].segment.from - (stations[a].segment.to - stations[a].segment.from),
  )
  const placed = new Map<number, PlacedLabel | null>()
  for (const index of byLength) {
    const { segment, dotX, dotY } = stations[index]
    const rate = `${formatCentsPerDollar(segment.savingPerDollar)} per $1`
    const texts = [`From ${formatSGD(segment.from)}: ${rate}`, `${formatSGD(segment.from)}: ${rate}`]

    const candidates: Candidate[] = []
    texts.forEach((text, version) => {
      // Dropping "From" is a last resort, so it costs more than any move of the full label.
      const extra = version * 60
      // Below-right, sliding right so a steep route is clear of the text (and lower if need be).
      for (const lower of [0, 18, 36]) {
        const baseline = Math.min(dotY + fs + 11 + lower, bottomLimit)
        for (const slide of slides) {
          candidates.push({ text, anchor: 'start', x: dotX + 12 + slide, baseline, cost: extra + slide + lower * 1.5 })
        }
      }
      // Above-left of the dot, then higher: free room, as the route is lower on that side.
      for (const higher of [0, 18, 36]) {
        candidates.push({ text, anchor: 'end', x: dotX - 12, baseline: dotY - 12 - higher, cost: extra + 12 + higher * 1.5 })
      }
      // Above-right, high enough to clear a rising route: how a label at the origin finds room.
      for (const higher of [0, 12, 24, 36, 48, 64, 80, 100, 130]) {
        candidates.push({ text, anchor: 'start', x: dotX + 12, baseline: dotY - 12 - higher, cost: extra + 20 + higher })
      }
      candidates.push({ text, anchor: 'end', x: dotX - 12, baseline: dotY + fs + 11, cost: extra + 60 })
    })

    const label = firstThatFits(candidates, s, fits)
    if (label) take(label.box)
    placed.set(index, label)
  }
  return stations.map(({ dotX, dotY }, index) => ({ dotX, dotY, label: placed.get(index) ?? null }))
}
