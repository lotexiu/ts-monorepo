import type { TContextAction } from '../../core/context-menu'
import { downloadEntry, applyAsAvatar, applyAsWallpaper } from '../imagens/state'
import { isImage, TRASH } from '../../system/files/tree'
import type { TEntry } from '../../system/files/types'
import { sendToDesktop } from '../../shell/desktop-drop'
import { DESKTOP, isBaseFolder } from '../../system/files/samples'
import { openEntry } from './open'
import { clearTrash, clipboard, goBack, goUp, hold, inTrash, location, newFolderHere, newTextHere, paste, removeSelected, renaming, restoreSelected, select, selectedIds, selection, shownEntries, showAsList, trashedCount } from './state'

export function entryActions(entry: TEntry): readonly TContextAction[] {
	if (!selection().has(entry.id)) select(entry.id, false)
	const several = selectedIds().length > 1
	if (inTrash()) {
		return [
			{ label: 'Restaurar', run: restoreSelected, disabled: location() !== TRASH },
			{ label: 'Apagar de vez', run: removeSelected },
		]
	}
	const imageActions: readonly TContextAction[] = [
		{ label: 'Usar como papel de parede', run: () => void applyAsWallpaper(entry.id) },
		{ label: 'Usar como foto de perfil', run: () => void applyAsAvatar(entry.id) },
	]
	return [
		{ label: 'Abrir', run: () => openEntry(entry.id), disabled: several },
		...(isImage(entry) && !several ? imageActions : []),
		{ label: 'Copiar', run: () => hold(false) },
		{ label: 'Recortar', run: () => hold(true) },
		...(entry.kind === 'folder' ? [{ label: 'Colar dentro', run: () => void paste(entry.id), disabled: clipboard() === undefined || several }] : [{ label: 'Baixar', run: () => void downloadEntry(entry.id), disabled: several }]),
		...(location() === DESKTOP || entry.id === DESKTOP ? [] : [{ label: isBaseFolder(entry.id) ? 'Criar atalho na área de trabalho' : 'Mover para a área de trabalho', run: () => sendToDesktop(selectedIds()) }]),
		{ label: 'Renomear', run: () => renaming.set(entry.id), disabled: several },
		{ label: 'Mover para a lixeira', run: removeSelected },
	]
}

export function folderActions(): readonly TContextAction[] {
	if (inTrash()) return [{ label: 'Esvaziar a lixeira', run: clearTrash, disabled: trashedCount() === 0 }]
	return [
		{ label: 'Nova pasta', run: newFolderHere },
		{ label: 'Novo texto', run: () => void newTextHere() },
		{ label: 'Colar', run: () => void paste(), disabled: clipboard() === undefined },
		{ label: 'Selecionar tudo', run: selectAll, disabled: shownEntries().length === 0 },
		{ label: showAsList() ? 'Ver em ícones' : 'Ver em lista', run: () => showAsList.set(!showAsList()) },
	]
}

function selectAll(): void {
	selection.set(new Set(shownEntries().map((entry) => entry.id)))
}

function moveSelection(host: HTMLElement, offset: number): void {
	const list = shownEntries()
	if (list.length === 0) return
	const current = list.findIndex((entry) => selection().has(entry.id))
	const target = list[Math.min(list.length - 1, Math.max(0, current === -1 ? 0 : current + offset))]
	select(target.id, false)
	host.querySelector<HTMLElement>(`[data-entry-id="${CSS.escape(target.id)}"]`)?.focus()
}

function columnsOf(host: HTMLElement): number {
	const items = [...host.querySelectorAll<HTMLElement>('[data-entry-id]')]
	const first = items[0]?.offsetTop
	return Math.max(1, items.filter((item) => item.offsetTop === first).length)
}

export function handleExplorerKey(event: KeyboardEvent, host: HTMLElement): void {
	if (renaming() !== undefined || event.altKey) return
	const withControl = event.ctrlKey || event.metaKey
	const controlled: Readonly<Record<string, () => void>> = { a: selectAll, c: () => hold(false), x: () => hold(true), v: () => void paste() }
	const direct: Readonly<Record<string, () => void>> = {
		Enter: () => selectedIds().length === 1 && openEntry(selectedIds()[0]),
		Delete: removeSelected,
		F2: () => renaming.set(selectedIds()[0]),
		Backspace: () => (event.shiftKey ? goBack() : goUp()),
		Escape: () => selection.set(new Set()),
		ArrowRight: () => moveSelection(host, 1),
		ArrowLeft: () => moveSelection(host, -1),
		ArrowDown: () => moveSelection(host, columnsOf(host)),
		ArrowUp: () => moveSelection(host, -columnsOf(host)),
	}
	const action = withControl ? controlled[event.key.toLowerCase()] : direct[event.key]
	if (action === undefined) return
	event.preventDefault()
	event.stopPropagation()
	action()
}
