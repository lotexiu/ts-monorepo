import { createOverlay, whileOn } from './overlay'
import { cursorFinder, dwellClick, dwellSeconds } from './preferences'

const STILL_PIXELS = 6
const DOUBLE_TAP_MILLISECONDS = 420
const FINDER_MILLISECONDS = 900
const FINDER_START_SCALE = 6
const CLICKABLE_SELECTOR = 'button, a[href], input, select, textarea, label, summary, [role="button"], [role="link"], [role="switch"], [role="checkbox"], [role="radio"], [role="tab"], [role="option"], [role="gridcell"], [role="menuitem"], [role="menuitemcheckbox"], [role="slider"]'
const OPENED_BY_DOUBLE_CLICK_SELECTOR = '.desk-icon, .files-entry'

const pointer = { x: 0, y: 0, identifier: 1 }

function pressAt(target: Element): void {
	const place = { bubbles: true, cancelable: true, composed: true, clientX: pointer.x, clientY: pointer.y, button: 0, detail: 1, view: window }
	const held = { ...place, pointerId: pointer.identifier, pointerType: 'mouse', isPrimary: true }
	target.dispatchEvent(new PointerEvent('pointerdown', { ...held, buttons: 1 }))
	target.dispatchEvent(new MouseEvent('mousedown', { ...place, buttons: 1 }))
	target.closest<HTMLElement>('button, a[href], input, select, textarea, [tabindex]')?.focus({ preventScroll: true })
	target.dispatchEvent(new PointerEvent('pointerup', held))
	target.dispatchEvent(new MouseEvent('mouseup', place))
	target.dispatchEvent(new MouseEvent('click', place))
	if (target.closest(OPENED_BY_DOUBLE_CLICK_SELECTOR) !== null) target.dispatchEvent(new MouseEvent('dblclick', { ...place, detail: 2 }))
}

function clickWhenStill(): () => void {
	const ring = createOverlay('dwell-ring')
	const anchor = { x: Number.NaN, y: Number.NaN }
	let timer: ReturnType<typeof setTimeout> | undefined
	const cancel = () => {
		clearTimeout(timer)
		ring.removeAttribute('data-filling')
	}
	const wait = (event: PointerEvent) => {
		if (!event.isTrusted) return
		if (Math.hypot(event.clientX - anchor.x, event.clientY - anchor.y) < STILL_PIXELS) return
		Object.assign(anchor, { x: event.clientX, y: event.clientY })
		Object.assign(pointer, { x: event.clientX, y: event.clientY, identifier: event.pointerId })
		cancel()
		const target = document.elementFromPoint(event.clientX, event.clientY)
		if (event.buttons !== 0 || target === null || target.closest(CLICKABLE_SELECTOR) === null || target.closest(':disabled') !== null) return
		ring.style.translate = `${event.clientX}px ${event.clientY}px`
		ring.style.setProperty('--dwell-duration', `${dwellSeconds()}s`)
		void ring.offsetWidth
		ring.setAttribute('data-filling', '')
		timer = setTimeout(() => {
			cancel()
			const reached = document.elementFromPoint(pointer.x, pointer.y)
			if (reached !== null && reached.closest(CLICKABLE_SELECTOR) === target.closest(CLICKABLE_SELECTOR)) pressAt(reached)
		}, dwellSeconds() * 1000)
	}
	const cancelByHand = (event: Event) => {
		if (event.isTrusted) cancel()
	}
	window.addEventListener('pointermove', wait, { capture: true, passive: true })
	window.addEventListener('pointerdown', cancelByHand, { capture: true, passive: true })
	window.addEventListener('keydown', cancelByHand, { capture: true, passive: true })
	return () => {
		cancel()
		ring.remove()
		window.removeEventListener('pointermove', wait, { capture: true })
		window.removeEventListener('pointerdown', cancelByHand, { capture: true })
		window.removeEventListener('keydown', cancelByHand, { capture: true })
	}
}

export function showWhereCursorIs(): void {
	const ring = createOverlay('cursor-finder')
	ring.style.translate = `${pointer.x}px ${pointer.y}px`
	const animation = ring.animate({ scale: [FINDER_START_SCALE, 1], opacity: [0.2, 1] }, { duration: FINDER_MILLISECONDS, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' })
	animation.onfinish = () => ring.remove()
}

function findOnDoubleControl(): () => void {
	let lastTap = Number.NEGATIVE_INFINITY
	const follow = (event: PointerEvent) => void Object.assign(pointer, { x: event.clientX, y: event.clientY, identifier: event.pointerId })
	const notice = (event: KeyboardEvent) => {
		if (event.key !== 'Control' || event.repeat) {
			lastTap = Number.NEGATIVE_INFINITY
			return
		}
		const isSecond = event.timeStamp - lastTap < DOUBLE_TAP_MILLISECONDS
		lastTap = isSecond ? Number.NEGATIVE_INFINITY : event.timeStamp
		if (isSecond) showWhereCursorIs()
	}
	window.addEventListener('pointermove', follow, { capture: true, passive: true })
	window.addEventListener('keydown', notice, { capture: true, passive: true })
	return () => {
		window.removeEventListener('pointermove', follow, { capture: true })
		window.removeEventListener('keydown', notice, { capture: true })
	}
}

export function installPointerHelp(): () => void {
	const stops = [whileOn(dwellClick, clickWhenStill), whileOn(cursorFinder, findOnDoubleControl)]
	return () => stops.forEach((stop) => stop())
}
