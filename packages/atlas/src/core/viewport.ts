import { computed, signal } from '@lotexiu/typescript'
import type { TRect } from '@lotexiu/typescript'
import { PANEL_FLOAT_MARGIN, panelAutoHide, panelFloating, panelPosition, panelSize, panelThickness } from './panel'

const measureViewport = () => ({ width: window.innerWidth, height: window.innerHeight })

const viewportSize = signal(measureViewport())

export const deskArea = computed<TRect>(() => {
	const { width, height } = viewportSize()
	const position = panelPosition()
	const reserved = panelAutoHide() ? 0 : panelThickness(position, panelSize()) + (panelFloating() ? PANEL_FLOAT_MARGIN * 2 : 0)
	const vertical = position === 'left' || position === 'right'
	return {
		x: position === 'left' ? reserved : 0,
		y: position === 'top' ? reserved : 0,
		width: Math.max(0, width - (vertical ? reserved : 0)),
		height: Math.max(0, height - (vertical ? 0 : reserved)),
	}
})

export function followViewport(): () => void {
	const update = () => viewportSize.set(measureViewport())
	window.addEventListener('resize', update)
	return () => window.removeEventListener('resize', update)
}
