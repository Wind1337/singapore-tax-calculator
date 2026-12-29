import { useMemo, useState } from 'react'
import { Alert, Button, Grid, Text, Title } from '@mantine/core'
import { Footer } from '@/components/Footer'
import { AboutYouSection } from '@/components/form/AboutYouSection'
import { AlreadyPutInSection } from '@/components/form/AlreadyPutInSection'
import { FamilySection } from '@/components/form/FamilySection'
import { IncomeSection } from '@/components/form/IncomeSection'
import { OtherReliefsSection } from '@/components/form/OtherReliefsSection'
import { DeadlineBanner } from '@/components/optimizer/DeadlineBanner'
import { OptimizerPanel } from '@/components/optimizer/OptimizerPanel'
import { planBasis, plannedTaxFromBasis } from '@/components/optimizer/plan'
import { TradeOffPanel } from '@/components/optimizer/TradeOffPanel'
import { TaxBar } from '@/components/results/TaxBar'
import { TaxBreakdownTable } from '@/components/results/TaxBreakdownTable'
import { TaxSummary } from '@/components/results/TaxSummary'
import { ThemeToggle } from '@/components/ThemeToggle'
import { TrustFaq } from '@/components/TrustFaq'
import { YearControl } from '@/components/YearControl'
import { isInScope } from '@/domain/profile'
import { getRules, offeredYears, yearFor } from '@/domain/rules'
import { calculateTax } from '@/domain/tax/calculate'
import { usePlan } from '@/hooks/use-plan'
import { useTaxProfile } from '@/hooks/use-tax-profile'
import { singaporeDate } from '@/lib/dates'
import page from '@/components/page.module.css'
import classes from './App.module.css'

function App() {
  // Read once: the year the page opens on, the years on offer and the days left all go by the day
  // it was opened.
  const [today] = useState(() => singaporeDate(new Date()))
  const openingYear = yearFor(today)
  const { profile, update, reset } = useTaxProfile(openingYear)
  const { plan, setLevers, setExtraDonation, resetPlan } = usePlan()
  const rules = getRules(profile.ya)
  const sectionProps = { profile, update, rules }
  const inScope = isInScope(profile)
  const breakdown = useMemo(
    () => (inScope ? calculateTax(profile, rules) : null),
    [inScope, profile, rules],
  )
  // Remounting the form on reset also puts view-only choices (such as per month | per year) back.
  const [formKey, setFormKey] = useState(0)
  const hasIncome = breakdown !== null && breakdown.employmentIncome > 0
  // Computed once and shared between the optimizer panel and the planned breakdown.
  const basis = useMemo(
    () => (breakdown && hasIncome ? planBasis(profile, rules, breakdown, plan.extraDonation) : null),
    [breakdown, hasIncome, profile, rules, plan.extraDonation],
  )
  // The tax after the person's plan, to set beside the tax now; null while there is no plan.
  const planned = useMemo(
    () => (basis ? plannedTaxFromBasis(basis, rules, plan) : null),
    [basis, rules, plan],
  )

  return (
    <>
      <div className={page.page}>
        <header className={classes.header}>
          <div>
            <Title order={1}>Singapore Income Tax Optimiser</Title>
            <p className={classes.tagline}>“Claude, optimise my tax savings. Make no mistakes.”</p>
          </div>
          <div className={classes.controls}>
            <YearControl years={offeredYears(openingYear, today)} rules={rules} onChange={(ya) => update({ ya })} />
            <ThemeToggle />
          </div>
        </header>

        {inScope && <DeadlineBanner rules={rules} residency={profile.residency} today={today} />}

        <main>
          <Grid gap={{ base: 'xl', lg: 64 }}>
            <Grid.Col span={{ base: 12, lg: 5 }}>
              <form
                key={formKey}
                className={classes.form}
                aria-label="Your details"
                onSubmit={(event) => event.preventDefault()}
              >
                <AboutYouSection {...sectionProps} />
                <IncomeSection {...sectionProps} />
                <FamilySection {...sectionProps} />
                <OtherReliefsSection {...sectionProps} />
                <AlreadyPutInSection {...sectionProps} />
              </form>
              <Button
                variant="default"
                onClick={() => {
                  reset()
                  resetPlan()
                  setFormKey((key) => key + 1)
                }}
                mt={48}
              >
                Reset all inputs
              </Button>
            </Grid.Col>
            <Grid.Col span={{ base: 12, lg: 7 }}>
              {breakdown ? (
                <section aria-label="Results" className={classes.results}>
                  <TaxSummary breakdown={breakdown} rules={rules} />
                  {hasIncome && (
                    <div className={classes.optimizer}>
                      <OptimizerPanel
                        profile={profile}
                        rules={rules}
                        breakdown={breakdown}
                        basis={basis ?? undefined}
                        levers={plan.levers}
                        onLeversChange={setLevers}
                        extraDonation={plan.extraDonation}
                        onExtraDonationChange={setExtraDonation}
                      />
                    </div>
                  )}
                </section>
              ) : (
                <Alert
                  color="gray"
                  variant="outline"
                  role="status"
                  classNames={{ root: classes.notice, message: classes.noticeMessage }}
                >
                  <Text>
                    This calculator is only for Singapore tax residents. Non-residents aren't
                    eligible for personal reliefs, so there are no tax savings to calculate.
                  </Text>
                </Alert>
              )}
            </Grid.Col>
          </Grid>

          <div className={classes.reference}>
            {breakdown && hasIncome && (
              <>
                <TaxBreakdownTable breakdown={breakdown} planned={planned} rules={rules} />
                <TradeOffPanel rules={rules} />
              </>
            )}
            <TrustFaq />
          </div>
        </main>

        <Footer rules={rules} />
      </div>
      {breakdown && hasIncome && <TaxBar breakdown={breakdown} planned={planned} />}
    </>
  )
}

export default App
