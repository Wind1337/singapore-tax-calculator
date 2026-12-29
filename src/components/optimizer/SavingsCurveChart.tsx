import { useMemo } from 'react'
import { useElementSize } from '@mantine/hooks'
import { taxSavedAt } from '@/domain/optimizer/savings-curve'
import type { SavingsCurve } from '@/domain/results'
import { useGlide } from '@/hooks/use-glide'
import classes from './SavingsCurveChart.module.css'
import { axisLayout, BAR_HALF_HEIGHT, endMark, routePoints, scale, stationLabels } from './chart-geometry'

interface SavingsCurveChartProps {
  curve: SavingsCurve
  /** The person's chosen total contribution, in dollars. */
  selected: number
}

// Where nothing can be measured (tests), draw at this size.
const FALLBACK_WIDTH = 640
const FALLBACK_HEIGHT = 280

const STATION_RADIUS = 7

/**
 * The savings route: tax saved against the total put in, drawn like a line on a train map. A
 * station at each change in the saving rate, a dashed tail where savings stop, and a green marker
 * for the chosen amount. Decorative: the segment list beside it says the same in words.
 */
export function SavingsCurveChart({ curve, selected }: SavingsCurveChartProps) {
  const { ref, width: measuredWidth, height: measuredHeight } = useElementSize()
  const measured = measuredWidth > 0 && measuredHeight > 0
  const width = measured ? measuredWidth : FALLBACK_WIDTH
  const height = measured ? measuredHeight : FALLBACK_HEIGHT

  const s = useMemo(() => scale(curve, width, height), [curve, width, height])
  const route = useMemo(() => routePoints(curve, s), [curve, s])
  const axis = useMemo(() => axisLayout(s), [s])
  const end = useMemo(() => endMark(curve, s, axis), [curve, s, axis])
  const stations = useMemo(() => stationLabels(curve, s, axis, end), [curve, s, axis, end])

  const target = Math.min(Math.max(selected, 0), curve.maxContribution)
  // When room is used up the line gets shorter at once, while the glide is still on its way back
  // from an amount past the new end: hold the marker to the line.
  const glided = Math.min(useGlide(target), curve.maxContribution)
  const markerX = s.x(glided)
  const markerY = s.y(taxSavedAt(curve, glided))

  return (
    <div ref={ref} className={classes.plate}>
      <svg
        className={classes.svg}
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        focusable="false"
        style={{ visibility: measured ? 'visible' : 'hidden' }}
      >
        <text className={classes.axisTitle} x={axis.yTitle.x} y={axis.yTitle.y}>
          {axis.yTitle.text}
        </text>

        {axis.yTicks.map((tick) => (
          <g key={`y${tick.value}`}>
            <line className={classes.grid} x1={s.plot.left} x2={s.plot.right} y1={tick.gridY} y2={tick.gridY} />
            <text className={classes.tick} x={tick.x} y={tick.y} textAnchor={tick.anchor}>
              {tick.text}
            </text>
          </g>
        ))}
        {axis.xTicks.map((tick) => (
          <text key={`x${tick.value}`} className={classes.tick} x={tick.x} y={tick.y} textAnchor={tick.anchor}>
            {tick.text}
          </text>
        ))}
        <text className={classes.axisTitle} x={axis.xTitle.x} y={axis.xTitle.y} textAnchor={axis.xTitle.anchor}>
          {axis.xTitle.text}
        </text>

        <line
          className={classes.rule}
          x1={markerX}
          x2={markerX}
          y1={markerY}
          y2={s.plot.bottom}
        />

        {route.tail && <polyline className={classes.tail} points={route.tail} />}
        <polyline className={classes.route} points={route.solid} />

        {end && (
          <line
            className={classes.endBar}
            x1={end.x}
            x2={end.x}
            y1={end.y - BAR_HALF_HEIGHT}
            y2={end.y + BAR_HALF_HEIGHT}
          />
        )}

        {stations.map((station) => (
          <circle
            key={station.dotX}
            className={classes.station}
            cx={station.dotX}
            cy={station.dotY}
            r={STATION_RADIUS}
          />
        ))}

        <circle
          data-testid="you-are-here"
          className={classes.marker}
          cx={markerX}
          cy={markerY}
          r={STATION_RADIUS}
        />

        {stations.map(
          ({ label }) =>
            label && (
              <text
                key={label.text}
                className={classes.label}
                x={label.labelX}
                y={label.labelY}
                textAnchor={label.anchor}
                fontSize={s.fontSize}
              >
                {label.text}
              </text>
            ),
        )}
        {end?.label && (
          <text
            className={classes.endLabel}
            x={end.label.labelX}
            y={end.label.labelY}
            textAnchor={end.label.anchor}
            fontSize={s.fontSize}
          >
            {end.label.text}
          </text>
        )}
      </svg>
    </div>
  )
}
