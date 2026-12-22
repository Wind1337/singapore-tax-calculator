export type YearOfAssessment = 2026 | 2027 | 2028

/** One band of the resident rate table. `upTo` is the cumulative chargeable-income ceiling of the band; null = open-ended. */
export interface TaxBracket {
  upTo: number | null
  rate: number
}

/** Ascending by `minAge`; the applicable entry is the last one with `minAge <= age`. */
export interface AgeBandAmount {
  minAge: number
  amount: number
  /** The amount for a person with a disability, in place of `amount` (help text). */
  disabledAmount: number
}

/**
 * Ascending; thresholds are 0, 55, 60, 65, 70 (CPF age groups: up to 55, 55-60, 60-65, 65-70, over 70).
 * The applicable band is the last one whose `aboveAge` threshold has been passed (the rate changes
 * from the month after the birthday month).
 */
export interface CpfRateBand {
  aboveAge: number
  rate: number
}

export interface YearRules {
  ya: YearOfAssessment
  incomeYear: number
  /** ISO date (YYYY-MM-DD) by which SRS / CPF top-ups must be made to count for this YA. */
  contributionDeadline: string
  /** ISO date e-filing for this YA closes. Until then the year stays in the year switch. */
  filingDeadline: string
  /** ISO date the figures below were last checked against the sources. */
  rulesCheckedOn: string
  /**
   * Set while this year's tax rates, reliefs and top-up caps are not published, so the figures below
   * are those of the year `from`; `until` names when they are expected. The page says so. Null once
   * they are this year's own.
   */
  carriedOver: { from: YearOfAssessment; until: string } | null
  /** Days living or working in Singapore in the year that make a foreigner a tax resident (help text). */
  taxResidentMinDays: number
  taxBrackets: TaxBracket[]
  personalIncomeTaxRebate: { rate: number; cap: number } | null
  reliefCap: number
  donationMultiplier: number
  /** Years an unused donation deduction can be carried forward (help text: it is not modelled). */
  donationCarryForwardYears: number
  /** Annual income limit in the spouse / child / parent / caregiver / family top-up income tests (help text). */
  dependantIncomeLimit: number
  earnedIncomeRelief: AgeBandAmount[]
  spouseRelief: { normal: number; disabled: number }
  childRelief: {
    qcr: number
    disabled: number
    perChildCapWithWmcr: number
    /** A child qualifies for QCR if under this age at any time in the income year (or studying full-time). */
    qualifyingUnderAge: number
  }
  wmcr: {
    /** Fixed WMCR amount for the 1st, 2nd, 3rd+ child born/adopted from `fixedForBornFromYear`. */
    fixedByOrder: [number, number, number]
    /** Fraction (0.15 = 15%) of the mother's earned income for the 1st, 2nd, 3rd+ older child. */
    rateByOrder: [number, number, number]
    fixedForBornFromYear: number
  }
  parentRelief: {
    livingTogether: number
    notLivingTogether: number
    disabledLivingTogether: number
    disabledNotLivingTogether: number
    maxDependants: number
    /** A non-disabled parent must be at least this age to qualify (help text). */
    minAge: number
    /** Minimum spent in the year supporting a parent who does not live with you (help text). */
    minSupportIfNotLivingTogether: number
  }
  grandparentCaregiverRelief: number
  /** The child must be this age or younger for Grandparent Caregiver Relief (help text). */
  grandparentCaregiverChildMaxAge: number
  nsmanRelief: {
    nsman: { inactive: number; active: number }
    keyAppointment: { inactive: number; active: number }
    wife: number
    parent: number
  }
  cpf: {
    owCeilingMonthly: number
    annualWageCeiling: number
    /** Monthly total wages below which reduced employee rates apply. */
    reducedRatesBelowMonthlyWage: number
    employeeRates: CpfRateBand[]
  }
  srs: { capCitizenPr: number; capForeigner: number }
  cpfTopUp: {
    selfCap: number
    familyCap: number
    fullRetirementSum: number
    /** Age from which Special Account monies move to the Retirement Account (the balance field is then the RA). */
    retirementAccountFromAge: number
  }
  retirementFacts: {
    cpfInterestFloorPct: number
    cpfInterestFloorUntil: string
    /**
     * The SRS retirement age is fixed by the date of a person's first contribution: ascending by
     * `firstContributionFrom` (null = from the start); the applicable age is the last entry whose
     * date is on or before that first contribution.
     */
    srsRetirementAgeSchedule: { firstContributionFrom: string | null; age: number }[]
    srsEarlyPenaltyPct: number
    srsTaxablePct: number
    srsWithdrawalYears: number
    srsTaxFreeWithdrawalPerYear: number
  }
}
