import { computed, signal, ValueHistory } from '@lotexiu/typescript'
import { isBoolean, isOneOf, persistedSignal } from '../../core/persisted'
import { notify } from '../../core/notifications'
import { copyEntry, createFile, createFolder, deleteForever, emptyTrash, entries, entryOf, importFiles, moveEntries, renameEntry, restoreEntries, trashEntries } from '../../system/files/store'
import { ancestorsOf, childrenOf, isInside, isTrashed, ROOT, ROOT_NAME, searchEntries, sortEntries, TRASH, TRASH_NAME } from '../../system/files/tree'
import type { TEntry, TSortKey } from '../../system/files/types'

export type TPlace = { readonly id: string; readonly name: string; readonly icon: string }

export const SORT_LABELS: Readonly<Record<TSortKey, string>> = { name: 'Nome', modified: 'Data', size: 'Tamanho' }
export const SORT_KEYS = Object.keys(SORT_LABELS) as readonly TSortKey[]
export const ENTRY_DRAG_TYPE = 'application/x-atlas-entries'

const PLACE_ICONS: Readonly<Record<string, string>> = { 'area-de-trabalho': 'Monitor', documentos: 'FileText', imagens: 'Images', downloads: 'Download' }

const VISITS_KEPT = 50

const visited = new ValueHistory<string>(VISITS_KEPT)

export const location = computed(() => {
	const wanted = visited.current()?.value ?? ROOT
	return wanted === ROOT || wanted === TRASH || entryOf(wanted)?.kind === 'folder' ? wanted : ROOT
})
export const canGoBack = visited.canUndo
export const canGoForward = visited.canRedo
export const selection = signal<ReadonlySet<string>>(new Set())
export const renaming = signal<string | undefined>(undefined)
export const search = signal('')
export const clipboard = signal<{ readonly cut: boolean; readonly ids: readonly string[] } | undefined>(undefined)
export const showAsList = persistedSignal('atlas.files.list', false, isBoolean)
export const sortKey = persistedSignal<string | undefined>('atlas.files.sort', 'name', isOneOf(SORT_KEYS))

export const inTrash = computed(() => location() === TRASH || isTrashed(entries(), location()))

export const shownEntries = computed(() => {
	const found = search().trim() === '' ? childrenOf(entries(), location()) : searchEntries(entries(), search())
	return sortEntries(found, (sortKey() ?? 'name') as TSortKey)
})

export const breadcrumbs = computed<readonly TPlace[]>(() => {
	const first: TPlace = inTrash() ? { id: TRASH, name: TRASH_NAME, icon: 'Trash2' } : { id: ROOT, name: ROOT_NAME, icon: 'House' }
	return [first, ...ancestorsOf(entries(), location()).map((entry) => ({ id: entry.id, name: entry.name, icon: 'Folder' }))]
})

export const places = computed<readonly TPlace[]>(() => [
	{ id: ROOT, name: ROOT_NAME, icon: 'House' },
	...sortEntries(childrenOf(entries(), ROOT).filter((entry) => entry.kind === 'folder'), 'name').map((entry) => ({ id: entry.id, name: entry.name, icon: PLACE_ICONS[entry.id] ?? 'Folder' })),
	{ id: TRASH, name: TRASH_NAME, icon: 'Trash2' },
])

export const usedBytes = computed(() => entries().reduce((total, entry) => total + entry.size, 0))
export const trashedCount = computed(() => childrenOf(entries(), TRASH).length)

function clearView(): void {
	search.set('')
	selection.set(new Set())
	renaming.set(undefined)
}

export function goTo(id: string): void {
	clearView()
	if (id !== location()) visited.add(id)
}

export function goBack(): void {
	clearView()
	visited.undo()
}

export function goForward(): void {
	clearView()
	visited.redo()
}

export function goUp(): void {
	const parent = entryOf(location())?.parent
	if (parent !== undefined) goTo(parent)
}

export function select(id: string, extend: boolean): void {
	if (!extend) {
		selection.set(new Set([id]))
		return
	}
	const next = new Set(selection())
	if (!next.delete(id)) next.add(id)
	selection.set(next)
}

export const selectedIds = (): readonly string[] => shownEntries().filter((entry) => selection().has(entry.id)).map((entry) => entry.id)

export function newFolderHere(): void {
	const folder = createFolder(location() === TRASH ? ROOT : location(), 'Nova pasta')
	selection.set(new Set([folder.id]))
	renaming.set(folder.id)
}

export async function newTextHere(): Promise<void> {
	const file = await createFile(location() === TRASH ? ROOT : location(), 'Novo texto.txt', '')
	if (file === undefined) return
	selection.set(new Set([file.id]))
	renaming.set(file.id)
}

export function finishRenaming(name: string | undefined): void {
	const id = renaming()
	renaming.set(undefined)
	if (id !== undefined && name !== undefined) renameEntry(id, name)
}

export function hold(cut: boolean): void {
	const ids = selectedIds()
	if (ids.length > 0) clipboard.set({ cut, ids })
}

export async function paste(folder = location()): Promise<void> {
	const held = clipboard()
	if (held === undefined || isInside(entries(), folder, TRASH)) return
	if (held.cut) {
		moveEntries(held.ids, folder)
		clipboard.set(undefined)
		return
	}
	for (const id of held.ids) await copyEntry(id, folder)
}

export function removeSelected(): void {
	const ids = selectedIds()
	if (ids.length === 0) return
	const wasTrash = inTrash()
	const count = wasTrash ? deleteForever(ids) : trashEntries(ids)
	selection.set(new Set())
	if (!wasTrash && count > 0) notify('Foi para a lixeira', count === 1 ? (entryOf(ids[0])?.name ?? '') : `${count} itens`)
}

export function restoreSelected(): void {
	restoreEntries(selectedIds())
	selection.set(new Set())
}

export function clearTrash(): void {
	const count = emptyTrash()
	if (count > 0) notify('Lixeira vazia', count === 1 ? '1 item apagado de vez.' : `${count} itens apagados de vez.`)
}

export async function receiveFiles(files: Iterable<File>, folder = location()): Promise<void> {
	const imported = await importFiles([...files], isInside(entries(), folder, TRASH) ? ROOT : folder)
	if (imported > 0) notify('Arquivos guardados', imported === 1 ? '1 arquivo entrou na mesa.' : `${imported} arquivos entraram na mesa.`)
}

export function startEntryDrag(event: DragEvent, entry: TEntry): void {
	if (!selection().has(entry.id)) selection.set(new Set([entry.id]))
	event.dataTransfer?.setData(ENTRY_DRAG_TYPE, JSON.stringify(selectedIds()))
	if (event.dataTransfer !== null) event.dataTransfer.effectAllowed = 'move'
}

const carriesSomething = ({ dataTransfer }: DragEvent): boolean => dataTransfer !== null && (dataTransfer.types.includes(ENTRY_DRAG_TYPE) || dataTransfer.types.includes('Files'))

export function allowDrop(event: DragEvent): boolean {
	if (!carriesSomething(event)) return false
	event.preventDefault()
	event.stopPropagation()
	return true
}

export function dropInto(event: DragEvent, folder: string): void {
	if (!allowDrop(event) || event.dataTransfer === null) return
	const carried = event.dataTransfer.getData(ENTRY_DRAG_TYPE)
	if (carried === '') {
		void receiveFiles(event.dataTransfer.files, folder)
		return
	}
	const ids = JSON.parse(carried) as readonly string[]
	if (folder === TRASH) trashEntries(ids)
	else moveEntries(ids, folder)
	selection.set(new Set())
}
