import { GestureUtils } from '@lotexiu/dom'
import type { TPoint } from '@lotexiu/typescript'
import { windowDesk } from '../core/desk'
import type { TDeskWindow } from '../core/desk'
import { panelPosition } from '../core/panel'
import { dropIndex, keepInRow, neighborOffsets } from '../core/windows/reorder'
import type { TSpan } from '../core/windows/reorder'

const LIFT_DISTANCE = 6
const ROW_SELECTOR = '.taskbar-tasks'
const BACKWARD_KEYS: readonly string[] = ['ArrowLeft', 'ArrowUp']
const FORWARD_KEYS: readonly string[] = ['ArrowRight', 'ArrowDown']

type TRowDrag = { readonly row: HTMLElement; readonly tasks: readonly HTMLElement[]; readonly spans: readonly TSpan[]; readonly from: number; readonly pointer: TPoint; readonly vertical: boolean; lifted: boolean; to: number }

const isVertical = (): boolean => panelPosition() === 'left' || panelPosition() === 'right'

function measureRow(element: HTMLElement, pointer: TPoint): TRowDrag | undefined {
	const row = element.closest<HTMLElement>(ROW_SELECTOR)
	if (row === null) return undefined
	const vertical = isVertical()
	const tasks = [...row.querySelectorAll<HTMLElement>('.task')]
	const spans = tasks.map((task) => {
		const { left, top, width, height } = task.getBoundingClientRect()
		return vertical ? { start: top, size: height } : { start: left, size: width }
	})
	const from = tasks.indexOf(element)
	return { row, tasks, spans, from, pointer, vertical, lifted: false, to: from }
}

function drawRow({ tasks, spans, from, to, vertical }: TRowDrag, distance: number): void {
	const offsets = neighborOffsets(spans, from, to)
	tasks.forEach((task, index) => {
		const offset = index === from ? distance : offsets[index]
		task.style.translate = vertical ? `0 ${offset}px` : `${offset}px 0`
	})
}

function settleRow({ row, tasks }: TRowDrag): void {
	delete row.dataset.reordering
	for (const task of tasks) {
		delete task.dataset.dragging
		task.style.translate = ''
	}
}

export function connectTaskElement(element: HTMLElement, { id }: TDeskWindow): () => void {
	let drag: TRowDrag | undefined
	let ignoresNextClick = false

	const start = (pointer: TPoint): boolean => {
		ignoresNextClick = false
		drag = measureRow(element, pointer)
		return drag !== undefined
	}
	const move = (pointer: TPoint) => {
		if (drag === undefined) return
		const distance = drag.vertical ? pointer.y - drag.pointer.y : pointer.x - drag.pointer.x
		if (!drag.lifted && Math.abs(distance) < LIFT_DISTANCE) return
		drag.lifted = true
		drag.row.dataset.reordering = ''
		element.dataset.dragging = ''
		const kept = keepInRow(drag.spans, drag.from, distance)
		drag.to = dropIndex(drag.spans, drag.from, kept)
		drawRow(drag, kept)
	}
	const end = (cancelled: boolean) => {
		const finished = drag
		drag = undefined
		if (finished === undefined || !finished.lifted) return
		ignoresNextClick = !cancelled
		settleRow(finished)
		if (!cancelled) windowDesk.moveTask(id, finished.to)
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
		requestAnimationFrame(() => element.focus({ preventScroll: false }))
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
