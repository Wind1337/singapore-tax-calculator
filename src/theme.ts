import { createTheme, rem, SegmentedControl, Switch } from '@mantine/core'
import type { CSSVariablesResolver, MantineColorsTuple } from '@mantine/core'
import classes from './theme.module.css'

/*
 * Design tokens for the whole app. Colour always means something:
 * route blue = you can act, or it is the savings line; kept green = money you keep;
 * notice orange = the deadline strip only. Everything else stays neutral.
 *
 * Every colour has a light and a dark value under one name. CSS modules and the SVG chart read
 * them as `--sg-*` variables, which flip with the colour scheme, so nothing else branches on it.
 */
const palette = {
  concourse: '#F3F5F4',
  paper: '#FFFFFF',
  ink: '#1F2A33',
  platform: '#5F6B75',
  rule: '#D9DEE2',
  edge: '#838D96',
  route: '#005EC4',
  kept: '#00813A',
  notice: '#FA9E0D',
} as const

const darkPalette: Record<keyof typeof palette, string> = {
  concourse: '#172026',
  paper: '#1E2930',
  ink: '#E6ECEF',
  platform: '#A3AFB8',
  rule: '#2E3A42',
  edge: '#6B7882',
  route: '#5AA2F0',
  kept: '#3CC07A',
  notice: '#FA9E0D',
}

// The dark route blue, a step lighter, for a filled control that is hovered.
const darkRouteHover = '#7DB6F4'

// Shade 6 is the design hex; lighter shades tint towards white, darker towards black.
const route: MantineColorsTuple = [
  '#EBF2FA',
  '#D6E5F6',
  '#B3CFED',
  '#8AB5E4',
  '#5C98D9',
  '#2E7BCF',
  palette.route,
  '#0051A9',
  '#00448D',
  '#003772',
]

const kept: MantineColorsTuple = [
  '#EBF5EF',
  '#D6EBDF',
  '#B3D9C4',
  '#8AC5A4',
  '#5CAE81',
  '#2E985D',
  palette.kept,
  '#006F32',
  '#005D2A',
  '#004B22',
]

const notice: MantineColorsTuple = [
  '#FFF7EC',
  '#FEEFD8',
  '#FEE2B6',
  '#FDD290',
  '#FCC164',
  '#FBAF39',
  palette.notice,
  '#D7880B',
  '#B47209',
  '#915C08',
]

// Neutrals tuned to the page: gray-3 is close to the rule colour (decorative lines), gray-4 the
// edge colour (borders of inputs and other controls, 3:1 on white and on the page), gray-6 the platform colour
// (secondary text), gray-9 the ink colour.
const gray: MantineColorsTuple = [
  palette.concourse,
  '#ECEFF0',
  '#E4E8EA',
  palette.rule,
  palette.edge,
  '#78848E',
  palette.platform,
  '#4B5761',
  '#37434D',
  palette.ink,
]

// Mantine's own dark ramp (0 = lightest text, 9 = deepest background), set to the dark palette so
// that its dark-scheme controls (input fills, borders, hover fills) land on the design colours.
const dark: MantineColorsTuple = [
  darkPalette.ink,
  '#C7D0D6',
  darkPalette.platform,
  '#87939D',
  darkPalette.edge,
  darkPalette.rule,
  darkPalette.paper,
  darkPalette.concourse,
  '#10181D',
  '#0A1013',
]

const fontFamily =
  "'Plus Jakarta Sans Variable', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"

export const theme = createTheme({
  primaryColor: 'route',
  primaryShade: 6,
  colors: { route, kept, notice, gray, dark },
  black: palette.ink,
  white: palette.paper,
  fontFamily,
  lineHeights: { xs: '1.4', sm: '1.45', md: '1.5', lg: '1.5', xl: '1.5' },
  headings: {
    fontFamily,
    fontWeight: '600',
    sizes: {
      h1: { fontSize: rem(25), lineHeight: '1.25', fontWeight: '700' },
      h2: { fontSize: rem(20), lineHeight: '1.3', fontWeight: '600' },
      h3: { fontSize: rem(16), lineHeight: '1.5', fontWeight: '600' },
      h4: { fontSize: rem(16), lineHeight: '1.5', fontWeight: '600' },
      h5: { fontSize: rem(14), lineHeight: '1.5', fontWeight: '600' },
      h6: { fontSize: rem(14), lineHeight: '1.5', fontWeight: '600' },
    },
  },
  // 4 px base.
  spacing: { xs: rem(8), sm: rem(12), md: rem(16), lg: rem(24), xl: rem(32) },
  radius: { xs: rem(4), sm: rem(6), md: rem(10), lg: rem(14), xl: rem(20) },
  defaultRadius: 'md',
  shadows: { xs: 'none', sm: 'none', md: 'none', lg: 'none', xl: 'none' },
  // `lg` is the 1024 px wide-layout breakpoint; keep it in step with
  // `mantine-breakpoint-lg` in postcss.config.cjs.
  breakpoints: { xs: '36em', sm: '48em', md: '62em', lg: '64em', xl: '88em' },
  respectReducedMotion: true,
  focusRing: 'auto',
  // Mantine's default is the plain arrow, even on buttons and links.
  cursorType: 'pointer',
  components: {
    // Body and input text are 16 px (size md); help text is then 14 px.
    NumberInput: { defaultProps: { size: 'md' } },
    Select: { defaultProps: { size: 'md' } },
    Switch: Switch.extend({
      defaultProps: { size: 'md' },
      classNames: { input: classes.switchInput, track: classes.switchTrack },
    }),
    SegmentedControl: SegmentedControl.extend({
      defaultProps: { size: 'md', color: 'route' },
      classNames: {
        root: classes.segmentedRoot,
        control: classes.segmentedControl,
        label: classes.segmentedLabel,
      },
    }),
    Button: { defaultProps: { size: 'md' } },
  },
})

/** One scheme's colours as `--sg-*` variables. */
function sgVariables(colours: Record<keyof typeof palette, string>) {
  return {
    '--sg-concourse': colours.concourse,
    '--sg-paper': colours.paper,
    '--sg-ink': colours.ink,
    '--sg-platform': colours.platform,
    '--sg-rule': colours.rule,
    '--sg-edge': colours.edge,
    '--sg-route': colours.route,
    '--sg-kept': colours.kept,
    '--sg-notice': colours.notice,
  }
}

/** What Mantine's own variables should say in either scheme: the page, text and control colours. */
const mantineColours = {
  '--mantine-color-body': 'var(--sg-concourse)',
  '--mantine-color-text': 'var(--sg-ink)',
  '--mantine-color-dimmed': 'var(--sg-platform)',
  '--mantine-color-placeholder': 'var(--sg-platform)',
  '--mantine-color-default-border': 'var(--sg-edge)',
}

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    ...sgVariables(palette),
    ...mantineColours,
  },
  dark: {
    ...sgVariables(darkPalette),
    ...mantineColours,
    '--mantine-color-bright': 'var(--sg-ink)',
    '--mantine-color-default': 'var(--sg-paper)',
    '--mantine-color-default-color': 'var(--sg-ink)',
    '--mantine-color-anchor': 'var(--sg-route)',
    // On the dark page a filled route control is the light blue, with page-coloured text.
    '--mantine-color-white': 'var(--sg-concourse)',
    '--mantine-color-route-filled': 'var(--sg-route)',
    '--mantine-color-route-filled-hover': darkRouteHover,
    '--mantine-color-route-text': 'var(--sg-route)',
    '--mantine-color-route-outline': 'var(--sg-route)',
    '--mantine-color-route-light-color': 'var(--sg-route)',
  },
})
