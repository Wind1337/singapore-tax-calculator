import { describe, expect, it } from 'vitest'
import { buildSavingsCurve } from '@/domain/optimizer/savings-curve'
import { withCI } from '@/domain/optimizer/test-helpers'
import type { SavingsCurve } from '@/domain/results'
import { getRules } from '@/domain/rules'
import {
  AXIS_EM,
  axisLayout,
  END_LABEL_EM,
  endMark,
  formatTick,
  LABEL_EM,
  niceTicks,
  routePoints,
  scale,
  stationLabels,
  textWidth,
  TICK_EM,
} from './chart-geometry'
import type { Box } from './chart-geometry'

/** 7¢ on the first 10,000, 3.5¢ on the next 10,000, then nothing up to 31,300. */
const curve: SavingsCurve = {
  baselineNetTax: 3_000,
  maxContribution: 31_300,
  points: [
    { contribution: 0, taxSaved: 0, netTax: 3_000 },
    { contribution: 10_000, taxSaved: 700, netTax: 2_300 },
    { contribution: 20_000, taxSaved: 1_050, netTax: 1_950 },
    { contribution: 31_300, taxSaved: 1_050, netTax: 1_950 },
  ],
  segments: [
    { from: 0, to: 10_000, savingPerDollar: 0.07 },
    { from: 10_000, to: 20_000, savingPerDollar: 0.035 },
    { from: 20_000, to: 31_300, savingPerDollar: 0 },
  ],
  noMoreSavingsAt: 20_000,
}

describe('scale', () => {
  it('maps the first point to the left and bottom of the plot and the maximum to the right and top', () => {
    const s = scale(curve, 640, 280)
    expect(s.x(0)).toBe(s.plot.left)
    expect(s.y(0)).toBe(s.plot.bottom)
    expect(s.x(curve.maxContribution)).toBe(s.plot.right)
    expect(s.y(1_050)).toBe(s.plot.top)
  })

  it('keeps the plot inside the chart, with room for axis labels', () => {
    const s = scale(curve, 640, 280)
    expect(s.plot.left).toBeGreaterThanOrEqual(40)
    expect(s.plot.right).toBeLessThan(640)
    expect(s.plot.top).toBeGreaterThan(0)
    expect(s.plot.bottom).toBeLessThan(280)
  })

  it('places points in proportion', () => {
    const s = scale(curve, 640, 280)
    const midX = (s.plot.left + s.plot.right) / 2
    expect(s.x(31_300 / 2)).toBeCloseTo(midX)
    expect(s.y(1_050 / 2)).toBeCloseTo((s.plot.top + s.plot.bottom) / 2)
  })

  it('does not produce NaN when there is nothing to plot', () => {
    const empty: SavingsCurve = {
      baselineNetTax: 0,
      maxContribution: 0,
      points: [{ contribution: 0, taxSaved: 0, netTax: 0 }],
      segments: [],
      noMoreSavingsAt: null,
    }
    const s = scale(empty, 320, 220)
    expect(Number.isFinite(s.x(0))).toBe(true)
    expect(Number.isFinite(s.y(0))).toBe(true)
  })

  it('uses a tighter padding on narrow charts', () => {
    expect(scale(curve, 320, 220).plot.left).toBeLessThan(scale(curve, 640, 280).plot.left)
  })
})

describe('niceTicks', () => {
  it('picks a few round values from 0 up to the maximum', () => {
    expect(niceTicks(31_300)).toEqual([0, 10_000, 20_000, 30_000])
    expect(niceTicks(1_950)).toEqual([0, 500, 1_000, 1_500])
    expect(niceTicks(10_000)).toEqual([0, 5_000, 10_000])
  })

  it('stays within the maximum and is ascending', () => {
    for (const max of [120, 999, 4_321, 15_300, 50_000, 123_456]) {
      const ticks = niceTicks(max)
      expect(ticks[0]).toBe(0)
      expect(ticks.at(-1)!).toBeLessThanOrEqual(max)
      expect([...ticks].sort((a, b) => a - b)).toEqual(ticks)
      expect(ticks.length).toBeLessThanOrEqual(6)
    }
  })

  it('has just the origin when there is no range', () => {
    expect(niceTicks(0)).toEqual([0])
  })
})

describe('formatTick', () => {
  it('writes thousands as $10k and keeps small amounts whole', () => {
    expect(formatTick(0)).toBe('$0')
    expect(formatTick(500)).toBe('$500')
    expect(formatTick(1_000)).toBe('$1k')
    expect(formatTick(2_500)).toBe('$2.5k')
    expect(formatTick(10_000)).toBe('$10k')
  })
})

const touches = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/** Every box the chart draws text in, other than the labels under test. */
function axisBoxes(sc: ReturnType<typeof scale>): Box[] {
  const axis = axisLayout(sc)
  return [axis.yTitle.box, axis.xTitle.box, ...axis.yTicks.map((t) => t.box), ...axis.xTicks.map((t) => t.box)]
}

function labelBoxes(c: SavingsCurve, sc: ReturnType<typeof scale>): Box[] {
  const end = endMark(c, sc)
  return [
    ...stationLabels(c, sc).flatMap((st) => (st.label ? [st.label.box] : [])),
    ...(end?.label ? [end.label.box] : []),
  ]
}

/*
 * Widths in px that Chrome drew these texts at on the built page, in Plus Jakarta Sans with
 * proportional figures (ticks in tabular figures): the widest per character, the widest overall
 * and the narrowest, for each kind of chart text, at both font sizes.
 */
const CHROME_WIDTHS: { kind: 'label' | 'endLabel' | 'axis' | 'tick'; text: string; fontSize: number; width: number }[] = [
  { kind: 'label', text: 'From $8,600: 20¢ per $1', fontSize: 12, width: 140.2 },
  { kind: 'label', text: 'From $8,600: 20¢ per $1', fontSize: 13, width: 151.86 },
  { kind: 'label', text: 'From $14,600: 11.5¢ per $1', fontSize: 13, width: 161.78 },
  // Plus Jakarta Sans draws a "0" wide, so labels with many of them are the widest per character:
  // 0.521 and 0.523 em at 13 px.
  { kind: 'label', text: 'From $20,000: 20¢ per $1', fontSize: 13, width: 162.55 },
  { kind: 'label', text: 'From $40,000: 20¢ per $1', fontSize: 13, width: 163.18 },
  { kind: 'endLabel', text: 'No more savings beyond $25,800', fontSize: 12, width: 192.89 },
  { kind: 'endLabel', text: 'No more savings beyond $25,800', fontSize: 13, width: 208.95 },
  // 0.544 em at 13 px, the widest per character.
  { kind: 'endLabel', text: 'No more savings beyond $40,000', fontSize: 13, width: 212.16 },
  { kind: 'axis', text: 'Tax saved', fontSize: 12, width: 54.5 },
  { kind: 'axis', text: 'Total you put in', fontSize: 12, width: 83.52 },
  { kind: 'tick', text: '$0', fontSize: 12, width: 14.96 },
  { kind: 'tick', text: '$100', fontSize: 12, width: 29.36 },
]

describe('text width estimates', () => {
  const EM = { label: LABEL_EM, endLabel: END_LABEL_EM, axis: AXIS_EM, tick: TICK_EM }

  it('cover what Chrome draws, with no help from the slack', () => {
    for (const { kind, text, fontSize, width } of CHROME_WIDTHS) {
      // Take the 6 px of slack off: the per-character estimate must hold on its own.
      expect(textWidth(text, fontSize, EM[kind]) - 6, `${kind} ${text} @${fontSize}`).toBeGreaterThanOrEqual(width)
    }
  })

  it('stay within a fifth of the drawn width, so labels are not crowded out', () => {
    for (const { kind, text, fontSize, width } of CHROME_WIDTHS) {
      expect(textWidth(text, fontSize, EM[kind]) - 6, `${kind} ${text} @${fontSize}`).toBeLessThan(width * 1.2)
    }
  })

  it('size the end label from its own, wider estimate', () => {
    const mark = endMark(curve, scale(curve, 640, 280))!
    const { box, text } = mark.label!
    expect(box.right - box.left).toBeCloseTo(textWidth(text, 13, END_LABEL_EM))
  })
})

describe('stationLabels', () => {
  const s = scale(curve, 640, 280)

  it('labels the start of every segment that saves tax, in plain words', () => {
    const labels = stationLabels(curve, s).map((st) => st.label?.text)
    expect(labels).toEqual(['From $0: 7¢ per $1', 'From $10,000: 3.5¢ per $1'])
  })

  it('puts each station dot on the line', () => {
    const [first, second] = stationLabels(curve, s)
    expect([first.dotX, first.dotY]).toEqual([s.x(0), s.y(0)])
    expect([second.dotX, second.dotY]).toEqual([s.x(10_000), s.y(700)])
  })

  it('keeps every label inside the chart and clear of the other labels and the axis text', () => {
    for (const width of [320, 375, 640, 900]) {
      const sc = scale(curve, width, 280)
      const boxes = labelBoxes(curve, sc)
      const axis = axisBoxes(sc)
      boxes.forEach((b, i) => {
        expect(b.left).toBeGreaterThanOrEqual(0)
        expect(b.right).toBeLessThanOrEqual(width)
        expect(b.top).toBeGreaterThanOrEqual(0)
        expect(b.bottom).toBeLessThanOrEqual(280)
        for (const other of boxes.slice(i + 1)) expect(touches(b, other)).toBe(false)
        for (const text of axis) expect(touches(b, text)).toBe(false)
      })
    }
  })

  it('finds room for crowded labels without overlapping, above the line where it must', () => {
    // The second and third stations are 4,000 apart and almost level, so the third label
    // cannot sit below the line without running into the second.
    const crowded: SavingsCurve = {
      baselineNetTax: 1_000,
      maxContribution: 30_000,
      points: [
        { contribution: 0, taxSaved: 0, netTax: 1_000 },
        { contribution: 10_000, taxSaved: 500, netTax: 500 },
        { contribution: 14_000, taxSaved: 520, netTax: 480 },
        { contribution: 20_000, taxSaved: 535, netTax: 465 },
        { contribution: 30_000, taxSaved: 535, netTax: 465 },
      ],
      segments: [
        { from: 0, to: 10_000, savingPerDollar: 0.05 },
        { from: 10_000, to: 14_000, savingPerDollar: 0.005 },
        { from: 14_000, to: 20_000, savingPerDollar: 0.0025 },
        { from: 20_000, to: 30_000, savingPerDollar: 0 },
      ],
      noMoreSavingsAt: 20_000,
    }
    const sc = scale(crowded, 640, 280)
    const stations = stationLabels(crowded, sc)
    expect(stations).toHaveLength(3)
    expect(stations.every((st) => st.label !== null)).toBe(true)
    const boxes = labelBoxes(crowded, sc)
    boxes.forEach((b, i) => boxes.slice(i + 1).forEach((o) => expect(touches(b, o)).toBe(false)))
  })

  it('leaves a label off rather than overlap when there is no room for it', () => {
    // A 150 px wide plot cannot hold two of these labels side by side.
    const sc = scale(curve, 200, 140)
    const stations = stationLabels(curve, sc)
    expect(stations).toHaveLength(2)
    const boxes = labelBoxes(curve, sc)
    boxes.forEach((b, i) => boxes.slice(i + 1).forEach((o) => expect(touches(b, o)).toBe(false)))
  })
})

describe('endMark', () => {
  it('stands the end bar where savings stop, with a plain-language label that stays inside the chart', () => {
    for (const width of [320, 640]) {
      const s = scale(curve, width, 280)
      const mark = endMark(curve, s)
      expect(mark).not.toBeNull()
      expect(mark!.x).toBe(s.x(20_000))
      expect(mark!.y).toBe(s.y(1_050))
      const { label } = mark!
      expect(label?.text).toBe('No more savings beyond $20,000')
      expect(label!.box.left).toBeGreaterThanOrEqual(0)
      expect(label!.box.right).toBeLessThanOrEqual(width)
      expect(label!.box.top).toBeGreaterThanOrEqual(0)
    }
  })

  it('is absent when savings never stop', () => {
    expect(endMark({ ...curve, noMoreSavingsAt: null }, scale(curve, 640, 280))).toBeNull()
  })

  it('keeps its label off the "Tax saved" title when savings stop near the left', () => {
    // CI 21,500: savings stop after $1,500, near the left edge and at the top of the plot.
    const early = buildSavingsCurve(withCI(21_500), getRules(2027))
    for (const [width, height] of [[341, 220], [682, 280]]) {
      const sc = scale(early, width, height)
      const mark = endMark(early, sc)!
      expect(mark.label).not.toBeNull()
      expect(touches(mark.label!.box, axisLayout(sc).yTitle.box)).toBe(false)
    }
  })
})

describe('label layout over many real curves', () => {
  const rules = getRules(2027)
  const sizes: [number, number][] = [
    [341, 220],
    [682, 280],
  ]

  // About 700 curves at two sizes, with the route sampled against every label: a few hundred ms
  // alone, several seconds on a busy machine. Breaches are collected and checked once, rather
  // than asserting inside the loops, and the test is given room.
  it('never lets two labels, the end bar, a station dot, the axis text or the route touch a label', () => {
    const kept: Record<number, { labelled: number; total: number }> = {
      341: { labelled: 0, total: 0 },
      682: { labelled: 0, total: 0 },
    }
    const violations: string[] = []
    for (let ci = 20_500; ci <= 200_000; ci += 500) {
      const c = buildSavingsCurve(withCI(ci), rules)
      if (c.maxContribution === 0) continue
      for (const [width, height] of sizes) {
        const sc = scale(c, width, height)
        const stations = stationLabels(c, sc)
        const end = endMark(c, sc)
        const boxes = labelBoxes(c, sc)
        const axis = axisBoxes(sc)
        const at = `CI ${ci} @${width}`

        boxes.forEach((b, i) => {
          for (const other of boxes.slice(i + 1)) if (touches(b, other)) violations.push(`${at}: labels`)
          for (const text of axis) if (touches(b, text)) violations.push(`${at}: axis text`)
          if (end) {
            const bar: Box = { left: end.x - 4, right: end.x + 4, top: end.y - 14, bottom: end.y + 14 }
            if (touches(b, bar)) violations.push(`${at}: end bar`)
          }
          for (const st of stations) {
            const dot: Box = { left: st.dotX - 8, right: st.dotX + 8, top: st.dotY - 8, bottom: st.dotY + 8 }
            if (touches(b, dot)) violations.push(`${at}: dot`)
          }
          if (b.left < 0) violations.push(`${at}: left`)
          if (b.right > width) violations.push(`${at}: right`)
          if (b.top < 0) violations.push(`${at}: top`)
          if (b.bottom > height) violations.push(`${at}: bottom`)
        })

        // The route itself, sampled along each straight piece, never runs through a label.
        for (let i = 1; i < c.points.length; i++) {
          const [x0, y0] = [sc.x(c.points[i - 1].contribution), sc.y(c.points[i - 1].taxSaved)]
          const [x1, y1] = [sc.x(c.points[i].contribution), sc.y(c.points[i].taxSaved)]
          for (let t = 0; t <= 1; t += 0.02) {
            const px = x0 + (x1 - x0) * t
            const py = y0 + (y1 - y0) * t
            for (const b of boxes) {
              if (px > b.left && px < b.right && py > b.top && py < b.bottom) {
                violations.push(`${at}: route through label`)
              }
            }
          }
        }

        kept[width].total += stations.length
        kept[width].labelled += stations.filter((st) => st.label).length
      }
    }
    expect(violations).toEqual([])
    // A label is dropped, not squeezed in, when there is no room within reach of its dot (two
    // stations a few pixels apart, mostly on a phone): nearly all of them are kept.
    expect(kept[682].labelled / kept[682].total).toBeGreaterThan(0.98)
    expect(kept[341].labelled / kept[341].total).toBeGreaterThan(0.93)
  }, 20_000)

  it('keeps a label on the profile that used to overlap (CI 123,600)', () => {
    const c = buildSavingsCurve(withCI(123_600), rules)
    for (const [width, height] of sizes) {
      const stations = stationLabels(c, scale(c, width, height))
      expect(stations.length).toBeGreaterThan(0)
      expect(stations.some((st) => st.label !== null)).toBe(true)
    }
  })
})

describe('routePoints', () => {
  const s = scale(curve, 640, 280)

  it('draws the solid route up to where savings stop, then a flat tail to the right edge', () => {
    const { solid, tail } = routePoints(curve, s)
    expect(solid).toBe(
      [
        [0, 0],
        [10_000, 700],
        [20_000, 1_050],
      ]
        .map(([c, saved]) => `${s.x(c)},${s.y(saved)}`)
        .join(' '),
    )
    expect(tail).toBe(`${s.x(20_000)},${s.y(1_050)} ${s.plot.right},${s.plot.top}`)
  })

  it('has no tail when savings never stop', () => {
    const open = { ...curve, noMoreSavingsAt: null }
    const { solid, tail } = routePoints(open, s)
    expect(tail).toBeNull()
    expect(solid.split(' ')).toHaveLength(curve.points.length)
  })
})
