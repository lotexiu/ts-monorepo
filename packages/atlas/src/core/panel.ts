import { isBetween, isBoolean, isOneOf, persistedSignal } from './persisted'

export const PANEL_POSITIONS = ['bottom', 'top', 'left', 'right'] as const
export type TPanelPosition = (typeof PANEL_POSITIONS)[number]

export const PANEL_ALIGNMENTS = ['start', 'center'] as const
export const PANEL_SIZE = { MINIMUM: 40, MAXIMUM: 84, DEFAULT: 52, VERTICAL_MINIMUM_WIDTH: 60 } as const
export const PANEL_FLOAT_MARGIN = 8
export const CURSOR_CHOICES = ['default', 'neon', 'pixel', 'large'] as const

export const panelPosition = persistedSignal<string | undefined>('atlas.panel.position', 'bottom', isOneOf(PANEL_POSITIONS))
export const panelAlignment = persistedSignal<string | undefined>('atlas.panel.alignment', 'start', isOneOf(PANEL_ALIGNMENTS))
export const panelSize = persistedSignal<number>('atlas.panel.size', PANEL_SIZE.DEFAULT, isBetween(PANEL_SIZE.MINIMUM, PANEL_SIZE.MAXIMUM))
export const panelFloating = persistedSignal('atlas.panel.floating', false, isBoolean)
export const panelFitContent = persistedSignal('atlas.panel.fit', false, isBoolean)
export const panelAutoHide = persistedSignal('atlas.panel.auto-hide', false, isBoolean)
export const panelLabels = persistedSignal('atlas.panel.labels', true, isBoolean)
export const panelFrameRate = persistedSignal('atlas.panel.frame-rate', true, isBoolean)
export const cursorChoice = persistedSignal<string | undefined>('atlas.cursor', 'default', isOneOf(CURSOR_CHOICES))

export function panelThickness(position: string | undefined, size: number): number {
	return position === 'left' || position === 'right' ? Math.max(PANEL_SIZE.VERTICAL_MINIMUM_WIDTH, size) : size
}
