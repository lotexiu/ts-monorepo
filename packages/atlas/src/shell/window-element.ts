import type { TPoint, TRect } from '@lotexiu/typescript'
import { desk, windowDesk } from '../core/desk'
import type { TDeskWindow } from '../core/desk'

const LIFT_DISTANCE = 6
const PRIMARY_BUTTON = 0
const TITLEBAR_SELECTOR = '[data-window-titlebar]'

type TWindowDrag = {
	readonly pointerId: number
	readonly grabbedAt: TPoint
	readonly home: TRect
	readonly startRect: TRect
	readonly moving: boolean
	lifted: boolean
	pulledFromMaximized: boolean
}

const pointOf = (event: PointerEvent): TPoint => ({ x: event.clientX, y: event.clientY })

export function connectWindowElement(element: HTMLElement, managed: TDeskWindow): () => void {
	const { id, frame } = managed
	let drag: TWindowDrag | undefined

	const begin = (event: PointerEvent) => {
		if (event.button !== PRIMARY_BUTTON || !(event.target instanceof Element)) return
		const titlebar = event.target.closest(TITLEBAR_SELECTOR)
		const onTitlebar = titlebar !== null && event.target.closest('button') === null
		if (onTitlebar) element.focus({ preventScroll: true })
		const pullable = onTitlebar && frame.state() === 'maximized'
		if (frame.gesture() === undefined && !pullable) return
		drag = { pointerId: event.pointerId, grabbedAt: pointOf(event), home: windowDesk.homeRectOf(id)!, startRect: frame.value(), moving: pullable || frame.gesture() === 'move', lifted: false, pulledFromMaximized: false }
	}

	const lift = (current: TWindowDrag, pointer: TPoint) => {
		current.lifted = true
		current.pulledFromMaximized = frame.state() === 'maximized'
		windowDesk.pullOut(id, current.grabbedAt, pointer)
		if (current.pulledFromMaximized) element.setPointerCapture(current.pointerId)
	}

	const move = (event: PointerEvent) => {
		if (drag === undefined || event.pointerId !== drag.pointerId || !drag.moving) return
		const pointer = pointOf(event)
		if (!drag.lifted && Math.hypot(pointer.x - drag.grabbedAt.x, pointer.y - drag.grabbedAt.y) < LIFT_DISTANCE) return
		if (!drag.lifted) lift(drag, pointer)
		else if (drag.pulledFromMaximized) frame.pointerMove(pointer)
		windowDesk.followDrag(pointer)
	}

	const finish = (event: PointerEvent) => {
		if (drag === undefined || event.pointerId !== drag.pointerId) return
		const finished = drag
		drag = undefined
		if (finished.pulledFromMaximized) frame.pointerUp()
		if (!finished.moving && frame.value() !== finished.startRect) windowDesk.forgetSnap(id)
		if (finished.lifted && event.type === 'pointerup') {
			windowDesk.followDrag(pointOf(event))
			const target = windowDesk.dropTarget()
			if (target !== undefined) windowDesk.place(id, target, finished.home)
		}
		windowDesk.dropTarget.set(undefined)
	}

	const handleKey = (event: KeyboardEvent) => {
		if (event.target === element && !event.altKey && frame.keydown(event)) windowDesk.forgetSnap(id)
	}

	element.addEventListener('pointerdown', begin)
	element.addEventListener('pointermove', move)
	element.addEventListener('pointerup', finish)
	element.addEventListener('pointercancel', finish)
	element.addEventListener('lostpointercapture', finish)
	element.addEventListener('keydown', handleKey)
	return () => {
		element.removeEventListener('pointerdown', begin)
		element.removeEventListener('pointermove', move)
		element.removeEventListener('pointerup', finish)
		element.removeEventListener('pointercancel', finish)
		element.removeEventListener('lostpointercapture', finish)
		element.removeEventListener('keydown', handleKey)
	}
}

export function focusWindow(id: string): void {
	const managed = desk.get(id)
	if (managed === undefined) return
	windowDesk.focus(id)
	requestAnimationFrame(() => {
		const element = document.getElementById(managed.frame.id)
		if (element !== null && !element.contains(document.activeElement)) element.focus({ preventScroll: true })
	})
}
