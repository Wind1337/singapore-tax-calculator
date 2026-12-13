/**
 * The most a dollar field takes, in SGD. An input bound, not a tax rule: it keeps an absurd
 * entry (or a pasted number) from turning a figure on the page into "$∞" or "NaN". It is far
 * above any real income, so no real entry is ever held back.
 */
export const MAX_MONEY_AMOUNT = 999_999_999
