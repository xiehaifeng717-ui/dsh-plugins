/**
 * Published DeepSeek prices, shared by the Host summary route that feeds the
 * mobile extension page.
 *
 * Kept identical to `PRICES` / `MODEL_ALIASES` at the top of `client.js`: that
 * copy prices the desktop dialog and sidebar badge, this one is served to the
 * phone. Prices are per 1M tokens; peak rates are exactly double the off-peak
 * rates. Unknown model ids fall back to `deepseek-flash` on both sides.
 */

export const PRICES = {
  'deepseek-flash': {
    cny: {
      peak: { hit: 0.04, miss: 2, output: 8 },
      offPeak: { hit: 0.02, miss: 1, output: 4 },
    },
    usd: {
      peak: { hit: 0.006, miss: 0.3, output: 1.2 },
      offPeak: { hit: 0.003, miss: 0.15, output: 0.6 },
    },
  },
  'deepseek-v4-pro': {
    cny: {
      peak: { hit: 0.3, miss: 9, output: 27 },
      offPeak: { hit: 0.15, miss: 4.5, output: 13.5 },
    },
    usd: {
      peak: { hit: 0.044, miss: 1.32, output: 3.96 },
      offPeak: { hit: 0.022, miss: 0.66, output: 1.98 },
    },
  },
}

/** Legacy model ids that still resolve to a current price table. */
export const MODEL_ALIASES = {
  'deepseek-v4-flash': 'deepseek-flash',
  'deepseek-v4-flash-vision-exp': 'deepseek-flash',
  'deepseek-v4-pro-0813': 'deepseek-v4-pro',
}
