import { monthsWorked } from '../months'
import type { YearRules } from '../rules/types'

type CpfRules = YearRules['cpf']

export interface EmployeeCpfInput {
  monthlySalary: number
  /** Null when not entered: a full year. */
  monthsEmployed: number | null
  annualBonus: number
  /** Null when not entered: the youngest band then applies all year. */
  birthYear: number | null
  /** Null when not entered: taken as December, the youngest band the birth year allows. */
  birthMonth: number | null
}

/** A birth month that is not known is taken as the last one, so the age bands change latest. */
const LATEST_BIRTH_MONTH = 12

export interface EmployeeCpfEstimate {
  /** Employee share on Ordinary Wages (monthly salary). */
  ordinary: number
  /** Employee share on Additional Wages (the bonus): what it adds to the month it is paid in. */
  additional: number
  total: number
}

/**
 * Rounds an SGD amount down to the whole dollar (CPF drops the cents of the employee share). Float
 * arithmetic can leave an exact whole-dollar amount just below it (65,535.99999999999 × 0.125), so the
 * value is snapped to 12 significant digits before flooring.
 */
function floorToDollar(x: number): number {
  return Math.floor(Number(x.toPrecision(12)))
}

/**
 * Employee CPF rate for wages paid in (`year`, `month`): the last band whose age threshold has been passed.
 * Threshold T is passed from the month after the T-th birthday month. Falls back to the first band if none is,
 * and uses it when the birth date is unknown (`birth` null).
 */
export function employeeCpfRate(
  cpf: CpfRules,
  birth: { year: number; month: number } | null,
  year: number,
  month: number,
): number {
  let rate = cpf.employeeRates[0].rate
  if (birth === null) return rate
  const monthIndex = year * 12 + month
  for (const band of cpf.employeeRates) {
    if (monthIndex > (birth.year + band.aboveAge) * 12 + birth.month) rate = band.rate
  }
  return rate
}

/**
 * The most an employee can have paid in compulsory CPF on a year's `pay` (salary and bonus): the
 * highest employee rate that can apply to them during the year (January's rate when their birth
 * year is known, otherwise the highest rate in the table) on pay up to the annual wage ceiling,
 * in whole dollars.
 */
export function maxEmployeeCpf(
  pay: number,
  cpf: CpfRules,
  age?: { birthYear: number | null; birthMonth: number | null; incomeYear: number },
): number {
  const highestRate =
    age !== undefined && age.birthYear !== null
      ? employeeCpfRate(
          cpf,
          { year: age.birthYear, month: age.birthMonth ?? LATEST_BIRTH_MONTH },
          age.incomeYear,
          1,
        )
      : Math.max(...cpf.employeeRates.map((band) => band.rate))
  return floorToDollar(Math.min(pay, cpf.annualWageCeiling) * highestRate)
}

/**
 * Estimated employee CPF for `incomeYear`, employed from January for `monthsEmployed` months (a
 * full year when that is null).
 * Each month's salary is capped at the OW ceiling; the bonus is treated as paid in the last month employed
 * and capped at the AW ceiling left after those ordinary wages. A month's share is rounded down to the whole
 * dollar once, on salary and bonus together, so `additional` is what the bonus adds to its month.
 */
export function estimateEmployeeCpf(
  input: EmployeeCpfInput,
  cpf: CpfRules,
  incomeYear: number,
): EmployeeCpfEstimate {
  const birth =
    input.birthYear === null
      ? null
      : { year: input.birthYear, month: input.birthMonth ?? LATEST_BIRTH_MONTH }
  const owSubject = Math.min(input.monthlySalary, cpf.owCeilingMonthly)
  const months = monthsWorked(input.monthsEmployed)

  let ordinary = 0
  let owTotal = 0
  for (let month = 1; month <= months; month++) {
    ordinary += floorToDollar(owSubject * employeeCpfRate(cpf, birth, incomeYear, month))
    owTotal += owSubject
  }

  const awCeiling = Math.max(0, cpf.annualWageCeiling - owTotal)
  const bonusRate = employeeCpfRate(cpf, birth, incomeYear, months)
  const awSubject = Math.min(input.annualBonus, awCeiling)
  const additional =
    floorToDollar((owSubject + awSubject) * bonusRate) - floorToDollar(owSubject * bonusRate)

  return { ordinary, additional, total: ordinary + additional }
}
