import { FocusUtils } from '@lotexiu/dom'
import { desk, windowDesk } from '../core/desk'
import { createOverlay } from './overlay'

const HIGHLIGHT_MILLISECONDS = 2600
const NAMESPACE = 'http://www.w3.org/2000/svg'
const MARKER_RADIUS = 11
const LEAVING_EVENTS = ['pointerdown', 'resize', 'wheel'] as const

let removeHighlight: (() => void) | undefined
let removeFocusOrder: (() => void) | undefined

export function bringWindowOf(element: Element): void {
	const owner = element.closest('section.window')
	const managed = desk.windows().find(({ frame }) => frame.id === owner?.id)
	if (managed !== undefined) windowDesk.focus(managed.id)
}

export function pointAt(element: Element): void {
	removeHighlight?.()
	if (!element.isConnected) return
	bringWindowOf(element)
	element.scrollIntoView({ block: 'center', inline: 'nearest' })
	const box = createOverlay('audit-highlight')
	let frame = 0
	const follow = () => {
		if (!element.isConnected) return remove()
		const bounds = element.getBoundingClientRect()
		Object.assign(box.style, { translate: `${bounds.x}px ${bounds.y}px`, width: `${bounds.width}px`, height: `${bounds.height}px` })
		frame = requestAnimationFrame(follow)
	}
	const remove = () => {
		cancelAnimationFrame(frame)
		clearTimeout(timer)
		box.remove()
		removeHighlight = undefined
	}
	const timer = setTimeout(remove, HIGHLIGHT_MILLISECONDS)
	removeHighlight = remove
	follow()
}

export const hideFocusOrder = (): void => removeFocusOrder?.()

function drawShape(name: string, attributes: Readonly<Record<string, string | number>>, text?: string): SVGElement {
	const shape = document.createElementNS(NAMESPACE, name)
	Object.entries(attributes).forEach(([attribute, value]) => shape.setAttribute(attribute, String(value)))
	if (text !== undefined) shape.textContent = text
	return shape
}

function isOnTop(element: Element): boolean {
	const box = element.getBoundingClientRect()
	const reached = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
	return reached !== null && (element.contains(reached) || element.closest('label')?.contains(reached) === true)
}

export function showFocusOrder(container: Element): void {
	hideFocusOrder()
	const stops = FocusUtils.tabbables(container)
		.map((element, index) => ({ element, order: index + 1 }))
		.filter(({ element }) => isOnTop(element))
		.map(({ element, order }) => {
			const box = element.getBoundingClientRect()
			return { order, x: Math.max(MARKER_RADIUS, box.left), y: Math.max(MARKER_RADIUS, box.top + box.height / 2) }
		})
	const layer = createOverlay('focus-order')
	const drawing = drawShape('svg', { width: '100%', height: '100%' })
	drawing.append(drawShape('polyline', { points: stops.map(({ x, y }) => `${x},${y}`).join(' ') }))
	stops.forEach(({ x, y, order }) => drawing.append(drawShape('circle', { cx: x, cy: y, r: MARKER_RADIUS }), drawShape('text', { x, y: y + 4, 'text-anchor': 'middle' }, String(order))))
	layer.append(drawing)
	const leave = new AbortController()
	removeFocusOrder = () => {
		leave.abort()
		layer.remove()
		removeFocusOrder = undefined
	}
	LEAVING_EVENTS.forEach((name) => window.addEventListener(name, hideFocusOrder, { signal: leave.signal, capture: true, passive: true }))
	window.addEventListener('keydown', (event) => event.key === 'Escape' && hideFocusOrder(), { signal: leave.signal, capture: true })
}
