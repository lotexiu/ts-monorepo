import { writable } from '@lotexiu/typescript'
import { cursorChoice } from '../core/panel'
import { isBetween, isBoolean, isOneOf, persistedSignal } from '../core/persisted'
import { deskTheme } from '../themes/engine'

export const TEXT_SCALE = { MINIMUM: 1, MAXIMUM: 1.6, STEP: 0.1 } as const
export const DWELL_SECONDS = { MINIMUM: 0.4, MAXIMUM: 3, STEP: 0.1, DEFAULT: 1 } as const
export const SPEECH_RATE = { MINIMUM: 0.5, MAXIMUM: 2, STEP: 0.1, DEFAULT: 1 } as const
export const FILTER_STRENGTH = { MINIMUM: 0.2, MAXIMUM: 1, STEP: 0.1, DEFAULT: 1 } as const

export const COLOR_FILTERS = ['none', 'protanopia', 'deuteranopia', 'tritanopia', 'grayscale', 'inverted'] as const
export type TColorFilter = (typeof COLOR_FILTERS)[number]

export const COLOR_FILTER_MODES = ['correct', 'simulate'] as const
export type TColorFilterMode = (typeof COLOR_FILTER_MODES)[number]

const asksFor = (query: string): boolean => typeof matchMedia !== 'undefined' && matchMedia(query).matches

const flag = (key: string, initial = false) => persistedSignal(`atlas.accessibility.${key}`, initial, isBoolean)
const amount = (key: string, { MINIMUM, MAXIMUM, DEFAULT }: { readonly MINIMUM: number; readonly MAXIMUM: number; readonly DEFAULT: number }) => persistedSignal<number>(`atlas.accessibility.${key}`, DEFAULT, isBetween(MINIMUM, MAXIMUM))

export const textScale = amount('text-scale', { ...TEXT_SCALE, DEFAULT: TEXT_SCALE.MINIMUM })
export const textSpacing = flag('text-spacing')
export const plainFont = flag('plain-font')
export const highContrast = flag('high-contrast', asksFor('(prefers-contrast: more)'))
export const solidSurfaces = flag('solid-surfaces', asksFor('(prefers-reduced-transparency: reduce)'))
export const colorFilter = persistedSignal<string | undefined>('atlas.accessibility.color-filter', 'none', isOneOf(COLOR_FILTERS))
export const colorFilterMode = persistedSignal<string | undefined>('atlas.accessibility.color-filter-mode', 'correct', isOneOf(COLOR_FILTER_MODES))
export const colorFilterStrength = amount('color-filter-strength', FILTER_STRENGTH)
export const flashOnNotice = flag('flash')
export const soundCaptions = flag('captions')
export const strongFocus = flag('strong-focus')
export const largeTargets = flag('large-targets')
export const dwellClick = flag('dwell-click')
export const dwellSeconds = amount('dwell-seconds', DWELL_SECONDS)
export const cursorFinder = flag('cursor-finder')
export const narratorEnabled = flag('narrator')
export const narratorSpeaks = flag('narrator-speaks')
export const narratorRate = amount('narrator-rate', SPEECH_RATE)

export const reduceMotion = writable(
	() => deskTheme.activeAdjustments().animated === false,
	(reduced) => deskTheme.setAdjustments({ ...deskTheme.adjustments(), animated: !reduced }),
)

export const largeCursor = writable(
	() => cursorChoice() === 'large',
	(large) => cursorChoice.set(large ? 'large' : 'default'),
)
