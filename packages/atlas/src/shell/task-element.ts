import { GestureUtils } from '@lotexiu/dom'
import type { TPoint } from '@lotexiu/typescript'
import { windowDesk } from '../core/desk'
import type { TDeskWindow } from '../core/desk'
import { panelPosition } from '../core/panel'
import { dropIndex, neighborOffsets, slotOffset } from '../core/windows/reorder'
import type { TSpan } from '../core/windows/reorder'

const LIFT_DISTANCE = 6
const GIVE_UP_DISTANCE = 60
const SCROLL_STEP = 14
const LANDING = { duration: 200, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' } as const
const ROW_SELECTOR = '.taskbar-tasks'
const BACKWARD_KEYS: readonly string[] = ['ArrowLeft', 'ArrowUp']
const FORWARD_KEYS: readonly string[] = ['ArrowRight', 'ArrowDown']

type TLift = {
	readonly row: HTMLElement
	readonly rowArea: DOMRect
	readonly tasks: readonly HTMLElement[]
	readonly spans: readonly TSpan[]
	readonly from: number
	readonly home: DOMRect
	readonly vertical: boolean
	readonly scroll: number
	readonly ghost: HTMLElement
	to: number
}

const scrollOf = (row: HTMLElement): number => row.scrollLeft + row.scrollTop

const along = (vertical: boolean, distance: number): TPoint => (vertical ? { x: 0, y: distance } : { x: distance, y: 0 })

const translateTo = ({ x, y }: TPoint): string => `${x}px ${y}px`

function createGhost(element: HTMLElement, home: DOMRect): HTMLElement {
	const ghost = element.cloneNode(true) as HTMLElement
	ghost.classList.add('task-ghost')
	ghost.setAttribute('aria-hidden', 'true')
	ghost.tabIndex = -1
	ghost.style.width = `${home.width}px`
	ghost.style.height = `${home.height}px`
	ghost.style.translate = translateTo(home)
	document.body.append(ghost)
	return ghost
}

function lift(element: HTMLElement): TLift | undefined {
	const row = element.closest<HTMLElement>(ROW_SELECTOR)
	if (row === null) return undefined
	const vertical = panelPosition() === 'left' || panelPosition() === 'right'
	const tasks = [...row.querySelectorAll<HTMLElement>('.task')]
	const spans = tasks.map((task) => {
		const { left, top, width, height } = task.getBoundingClientRect()
		return vertical ? { start: top, size: height } : { start: left, size: width }
	})
	const from = tasks.indexOf(element)
	const home = element.getBoundingClientRect()
	const ghost = createGhost(element, home)
	element.dataset.dragging = ''
	row.dataset.reordering = ''
	document.documentElement.dataset.taskDrag = ''
	return { row, rowArea: row.getBoundingClientRect(), tasks, spans, from, home, vertical, scroll: scrollOf(row), ghost, to: from }
}

function scrollNearEdge({ row, rowArea, vertical }: TLift, pointer: TPoint): void {
	const position = vertical ? pointer.y : pointer.x
	const [start, end] = vertical ? [rowArea.top, rowArea.bottom] : [rowArea.left, rowArea.right]
	const step = position < start + SCROLL_STEP ? -SCROLL_STEP : position > end - SCROLL_STEP ? SCROLL_STEP : 0
	if (step !== 0) row.scrollBy(vertical ? { top: step } : { left: step })
}

function openSlot({ tasks, spans, from, to, vertical }: TLift): void {
	const offsets = neighborOffsets(spans, from, to)
	tasks.forEach((task, index) => {
		task.style.translate = translateTo(along(vertical, index === from ? slotOffset(spans, from, to) : offsets[index]))
	})
}

function closeSlots({ row, tasks }: TLift): void {
	delete row.dataset.reordering
	for (const task of tasks) task.style.translate = ''
}

function land({ ghost, home, spans, from, to, vertical, row, scroll }: TLift, landed: () => void): void {
	const slot = along(vertical, slotOffset(spans, from, to) - (scrollOf(row) - scroll))
	const duration = document.documentElement.dataset.animated === 'false' ? 0 : LANDING.duration
	const flight = ghost.animate({ translate: translateTo({ x: home.x + slot.x, y: home.y + slot.y }), scale: 1, rotate: '0deg' }, { ...LANDING, duration, fill: 'forwards' })
	flight.onfinish = () => {
		ghost.remove()
		landed()
	}
}

export function connectTaskElement(element: HTMLElement, { id }: TDeskWindow): () => void {
	let pressed: TPoint | undefined
	let lifted: TLift | undefined
	let ignoresNextClick = false

	const start = (pointer: TPoint): boolean => {
		if (element.dataset.dragging !== undefined) return false
		ignoresNextClick = false
		pressed = pointer
		return true
	}
	const move = (pointer: TPoint) => {
		if (pressed === undefined) return
		const distance = { x: pointer.x - pressed.x, y: pointer.y - pressed.y }
		if (lifted === undefined) {
			if (Math.hypot(distance.x, distance.y) < LIFT_DISTANCE) return
			lifted = lift(element)
			if (lifted === undefined) return
			ignoresNextClick = true
			window.addEventListener('keydown', giveUpWithEscape, true)
		}
		const { home, spans, from, vertical, row, scroll, ghost } = lifted
		ghost.style.translate = translateTo({ x: home.x + distance.x, y: home.y + distance.y })
		const isAway = Math.abs(vertical ? distance.x : distance.y) > GIVE_UP_DISTANCE
		if (!isAway) scrollNearEdge(lifted, pointer)
		const travelled = (vertical ? distance.y : distance.x) + scrollOf(row) - scroll
		lifted.to = isAway ? from : dropIndex(spans, from, travelled)
		openSlot(lifted)
	}
	const end = (cancelled: boolean) => {
		const finished = lifted
		pressed = undefined
		lifted = undefined
		if (finished === undefined) return
		window.removeEventListener('keydown', giveUpWithEscape, true)
		delete document.documentElement.dataset.taskDrag
		if (cancelled) finished.to = finished.from
		closeSlots(finished)
		if (finished.to !== finished.from) windowDesk.moveTask(id, finished.to)
		land(finished, () => delete element.dataset.dragging)
	}
	const giveUpWithEscape = (event: KeyboardEvent) => {
		if (event.key !== 'Escape') return
		event.preventDefault()
		event.stopPropagation()
		end(true)
	}
	const ignoreClickOfDrag = (event: MouseEvent) => {
		if (!ignoresNextClick || event.detail === 0) return
		ignoresNextClick = false
		event.preventDefault()
		event.stopImmediatePropagation()
	}
	const moveByKey = (event: KeyboardEvent) => {
		if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return
		const step = BACKWARD_KEYS.includes(event.key) ? -1 : FORWARD_KEYS.includes(event.key) ? 1 : 0
		if (step === 0) return
		event.preventDefault()
		windowDesk.moveTask(id, windowDesk.tasksHere().findIndex((managed) => managed.id === id) + step)
		requestAnimationFrame(() => element.focus())
	}

	const stopTracking = GestureUtils.track(element, { start, move, end })
	element.style.touchAction = 'auto'
	element.addEventListener('click', ignoreClickOfDrag, true)
	element.addEventListener('keydown', moveByKey)
	return () => {
		stopTracking()
		element.removeEventListener('click', ignoreClickOfDrag, true)
		element.removeEventListener('keydown', moveByKey)
	}
}
