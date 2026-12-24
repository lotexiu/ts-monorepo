import { allowDrop, dropInto, ENTRY_DRAG_TYPE, selection } from '../apps/arquivos/state'
import { notify } from '../core/notifications'
import { desktopFileId, isDesktopFile, linkFolder, placeFilesAt, placedShortcuts, selectedShortcuts, settleShortcuts } from '../core/shortcuts'
import type { TShortcut } from '../core/shortcuts'
import { deskArea } from '../core/viewport'
import { DESKTOP, isBaseFolder } from '../system/files/samples'
import { createFile, entryOf, moveEntries, trashEntries } from '../system/files/store'
import { ROOT_NAME, ROOT, TRASH, TRASH_NAME } from '../system/files/tree'

type TPoint = { readonly x: number; readonly y: number }

const HOVER_ATTRIBUTE = 'data-drop-hover'
const GHOST_OFFSET = 14

const DROP_FOLDER_ATTRIBUTE = 'data-drop-folder'

export function sendToDesktop(ids: readonly string[], point?: TPoint): void {
	const folders = ids.filter(isBaseFolder)
	const files = ids.filter((id) => !isBaseFolder(id))
	folders.forEach((id) => linkFolder(id, entryOf(id)?.name ?? '', point))
	moveEntries(files, DESKTOP)
	const arrived = files.filter((id) => entryOf(id)?.parent === DESKTOP)
	if (point !== undefined) placeFilesAt(arrived, point, deskArea())
	selection.set(new Set())
	if (arrived.length > 0) selectedShortcuts.set(new Set(arrived.map(desktopFileId)))
}

async function receiveOnDesktop(files: readonly File[], point: TPoint): Promise<void> {
	const created: string[] = []
	for (const file of files) {
		const entry = await createFile(DESKTOP, file.name, file)
		if (entry !== undefined) created.push(entry.id)
	}
	if (created.length === 0) return
	placeFilesAt(created, point, deskArea())
	notify('Arquivos guardados', created.length === 1 ? '1 arquivo entrou na área de trabalho.' : `${created.length} arquivos entraram na área de trabalho.`)
}

export function dropOnDesktop(event: DragEvent, surface: HTMLElement): void {
	if (!allowDrop(event) || event.dataTransfer === null) return
	const bounds = surface.getBoundingClientRect()
	const point = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
	const carried = event.dataTransfer.getData(ENTRY_DRAG_TYPE)
	if (carried === '') void receiveOnDesktop([...event.dataTransfer.files], point)
	else sendToDesktop(JSON.parse(carried) as readonly string[], point)
}

const folderName = (id: string): string => ({ [ROOT]: ROOT_NAME, [TRASH]: TRASH_NAME })[id] ?? entryOf(id)?.name ?? ''

function carriedFiles(iconId: string): readonly string[] {
	const icons = selectedShortcuts().has(iconId) ? [...selectedShortcuts()] : [iconId]
	return placedShortcuts().filter((shortcut) => icons.includes(shortcut.id) && isDesktopFile(shortcut.id)).map((shortcut) => shortcut.entryId ?? '')
}

function folderUnder(point: TPoint, carried: readonly string[]): HTMLElement | undefined {
	for (const element of document.elementsFromPoint(point.x, point.y)) {
		const icon = element.closest<HTMLElement>('[data-shortcut-id]')
		if (icon !== null && carried.some((id) => icon.dataset.shortcutId === desktopFileId(id))) continue
		const target = element.closest<HTMLElement>(`[${DROP_FOLDER_ATTRIBUTE}]`)
		const folder = target?.dataset.dropFolder
		return target === null || folder === undefined || folder === '' || carried.includes(folder) ? undefined : target
	}
	return undefined
}

export function followIconDrag(element: HTMLElement, iconId: () => string): () => void {
	let target: HTMLElement | undefined
	let ghost: HTMLElement | undefined
	let pressed = false
	const release = () => {
		target?.removeAttribute(HOVER_ATTRIBUTE)
		ghost?.remove()
		target = undefined
		ghost = undefined
	}
	const start = (event: PointerEvent) => {
		pressed = event.button === 0
	}
	const follow = (event: PointerEvent) => {
		if (!pressed) return
		const carried = carriedFiles(iconId())
		const next = carried.length === 0 ? undefined : folderUnder({ x: event.clientX, y: event.clientY }, carried)
		if (next !== target) {
			release()
			target = next
			target?.setAttribute(HOVER_ATTRIBUTE, '')
		}
		if (target === undefined) return
		if (ghost === undefined) {
			ghost = document.createElement('div')
			ghost.className = 'drag-ghost'
			document.body.append(ghost)
		}
		const what = carried.length === 1 ? (entryOf(carried[0])?.name ?? '') : `${carried.length} itens`
		ghost.textContent = `${what} → ${folderName(target.dataset.dropFolder ?? '')}`
		ghost.style.translate = `${event.clientX + GHOST_OFFSET}px ${event.clientY + GHOST_OFFSET}px`
	}
	const finish = () => {
		if (!pressed) return
		pressed = false
		const folder = target?.dataset.dropFolder
		const id = iconId()
		const carried = carriedFiles(id)
		release()
		const moving = selectedShortcuts().has(id) ? selectedShortcuts() : new Set([id])
		if (folder !== undefined && folder !== DESKTOP) {
			if (folder === TRASH) trashEntries(carried)
			else moveEntries(carried, folder)
			selectedShortcuts.set(new Set())
		}
		settleShortcuts(new Set([...moving].filter((moved) => placedShortcuts().some((shortcut) => shortcut.id === moved))), deskArea())
	}
	const cancel = () => {
		pressed = false
		release()
	}
	element.addEventListener('pointerdown', start)
	element.addEventListener('pointermove', follow)
	element.addEventListener('pointerup', finish)
	element.addEventListener('pointercancel', cancel)
	return () => {
		cancel()
		element.removeEventListener('pointerdown', start)
		element.removeEventListener('pointermove', follow)
		element.removeEventListener('pointerup', finish)
		element.removeEventListener('pointercancel', cancel)
	}
}

export function mountDropTarget(element: HTMLElement, receive: (event: DragEvent) => void): () => void {
	const enter = (event: DragEvent) => {
		if (allowDrop(event)) element.dataset.over = ''
	}
	const leave = () => {
		delete element.dataset.over
	}
	const drop = (event: DragEvent) => {
		leave()
		receive(event)
	}
	element.addEventListener('dragover', enter)
	element.addEventListener('dragleave', leave)
	element.addEventListener('drop', drop)
	return () => {
		leave()
		element.removeEventListener('dragover', enter)
		element.removeEventListener('dragleave', leave)
		element.removeEventListener('drop', drop)
	}
}

export function mountFolderTarget(element: HTMLElement, folder: string | undefined): () => void {
	if (folder === undefined) return () => {}
	const stop = mountDropTarget(element, (event) => dropInto(event, folder))
	element.setAttribute(DROP_FOLDER_ATTRIBUTE, folder)
	return () => {
		stop()
		element.removeAttribute(DROP_FOLDER_ATTRIBUTE)
	}
}

export const mountDesktopTarget = (surface: HTMLElement): (() => void) => mountDropTarget(surface, (event) => dropOnDesktop(event, surface))

export const folderOfIcon = ({ entryId }: TShortcut): string | undefined => (entryId !== undefined && entryOf(entryId)?.kind === 'folder' ? entryId : undefined)
