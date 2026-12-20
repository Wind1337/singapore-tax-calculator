import { describe, expect, it } from 'vitest'
import { daysUntil, formatDate, formatMonthYear, previousDay, singaporeDate } from './dates'

describe('singaporeDate', () => {
  it('is the calendar day in Singapore (UTC+8), wherever the visitor is', () => {
    expect(singaporeDate(new Date('2026-12-31T15:59:59Z'))).toBe('2026-12-31')
    expect(singaporeDate(new Date('2026-12-31T16:00:00Z'))).toBe('2027-01-01')
    // The evening of 30 Dec in New York.
    expect(singaporeDate(new Date('2026-12-30T20:00:00-05:00'))).toBe('2026-12-31')
  })
})

describe('daysUntil', () => {
  it('counts calendar days', () => {
    expect(daysUntil('2026-12-31', '2026-12-12')).toBe(19)
  })

  it('is 0 on the day itself', () => {
    expect(daysUntil('2026-12-31', '2026-12-31')).toBe(0)
  })

  it('is negative once the date has passed', () => {
    expect(daysUntil('2025-12-31', '2026-12-12')).toBe(-346)
    expect(daysUntil('2026-12-31', '2027-01-01')).toBe(-1)
  })

  it('counts across a year end and a leap day', () => {
    expect(daysUntil('2027-01-05', '2026-12-30')).toBe(6)
    expect(daysUntil('2028-03-01', '2028-02-28')).toBe(2)
  })
})

describe('formatDate', () => {
  it('writes an ISO date as day, short month and year', () => {
    expect(formatDate('2026-12-31')).toBe('31 Dec 2026')
    expect(formatDate('2025-01-05')).toBe('5 Jan 2025')
    expect(formatDate('2027-09-30')).toBe('30 Sep 2027')
  })
})

describe('formatMonthYear', () => {
  it('writes the month in full', () => {
    expect(formatMonthYear('2022-07-01')).toBe('July 2022')
    expect(formatMonthYear('2026-06-30')).toBe('June 2026')
  })
})

describe('previousDay', () => {
  it('steps back one calendar day, across month and year ends', () => {
    expect(previousDay('2026-07-01')).toBe('2026-06-30')
    expect(previousDay('2027-01-01')).toBe('2026-12-31')
    expect(previousDay('2024-03-01')).toBe('2024-02-29')
    expect(previousDay('2026-12-15')).toBe('2026-12-14')
  })
})
