import { IdUtils } from '@lotexiu/typescript'
import { loadStored, removeStored, saveStored } from '../../core/blob-storage'
import { notify } from '../../core/notifications'
import { persistedSignal } from '../../core/persisted'
import { createSample, DESKTOP, desktopFolder, sampleEntries } from './samples'
import { ancestorsOf, childrenOf, cleanName, descendantsOf, findEntry, isInside, ROOT, TRASH, typeOfName, uniqueName } from './tree'
import type { TEntry } from './types'

const UNKNOWN_TYPE = 'application/octet-stream'

const contentKey = (id: string): string => `file:${id}`

const isEntry = (stored: unknown): boolean => {
	const entry = stored as Partial<TEntry> | null
	return typeof entry?.id === 'string' && typeof entry.name === 'string' && typeof entry.parent === 'string' && typeof entry.type === 'string' && typeof entry.size === 'number' && typeof entry.modified === 'number' && (entry.kind === 'file' || entry.kind === 'folder')
}

export const entries = persistedSignal<readonly TEntry[]>('atlas.files', sampleEntries(Date.now()), (stored) => Array.isArray(stored) && stored.every(isEntry), { followOtherTabs: true })

function keepDesktopFolder(): void {
	const desktop = findEntry(entries(), DESKTOP)
	if (desktop === undefined) entries.set([desktopFolder(Date.now()), ...entries()])
	else if (desktop.parent !== ROOT) entries.set(entries().map((entry) => (entry.id === DESKTOP ? { ...entry, parent: ROOT, trashedFrom: undefined } : entry)))
}

keepDesktopFolder()

export const entryOf = (id: string): TEntry | undefined => findEntry(entries(), id)

const isFolder = (id: string): boolean => id === ROOT || entryOf(id)?.kind === 'folder'

function update(id: string, change: Partial<TEntry>): void {
	entries.set(entries().map((entry) => (entry.id === id ? { ...entry, ...change } : entry)))
}

function reportFull(): void {
	notify('Não deu para salvar', 'O navegador recusou o arquivo: falta espaço ou o armazenamento está bloqueado.')
}

export function createFolder(parent: string, name: string): TEntry {
	const folder: TEntry = { id: IdUtils.short(), name: uniqueName(entries(), parent, cleanName(name) || 'Nova pasta'), parent, kind: 'folder', type: '', size: 0, modified: Date.now() }
	entries.set([...entries(), folder])
	return folder
}

export function ensureFolder(id: string, name: string, parent: string): string {
	if (isFolder(id) && !isInside(entries(), id, TRASH)) return id
	const home = isFolder(parent) && !isInside(entries(), parent, TRASH) ? parent : ROOT
	const existing = childrenOf(entries(), home).find((entry) => entry.kind === 'folder' && entry.name === name)
	return existing?.id ?? createFolder(home, name).id
}

export async function createFile(parent: string, name: string, content: Blob | string): Promise<TEntry | undefined> {
	const blob = typeof content === 'string' ? new Blob([content], { type: typeOfName(name) || 'text/plain' }) : content
	const id = IdUtils.short()
	try {
		await saveStored(contentKey(id), blob)
	} catch {
		reportFull()
		return undefined
	}
	const file: TEntry = { id, name: uniqueName(entries(), parent, cleanName(name) || 'Sem nome'), parent, kind: 'file', type: blob.type.split(';')[0] || typeOfName(name) || UNKNOWN_TYPE, size: blob.size, modified: Date.now() }
	entries.set([...entries(), file])
	return file
}

export async function readContent(id: string): Promise<Blob | undefined> {
	const entry = entryOf(id)
	if (entry === undefined || entry.kind === 'folder') return undefined
	const stored = await loadStored<Blob>(contentKey(id)).catch(() => undefined)
	if (stored !== undefined || entry.sample === undefined) return stored
	const created = await createSample(entry.sample)
	if (created === undefined) return undefined
	await saveStored(contentKey(id), created).catch(() => undefined)
	if (created.size !== entryOf(id)?.size) update(id, { size: created.size })
	return created
}

export const readText = async (id: string): Promise<string | undefined> => (await readContent(id))?.text()

export async function writeContent(id: string, content: Blob | string): Promise<boolean> {
	const entry = entryOf(id)
	if (entry === undefined || entry.kind === 'folder') return false
	const blob = typeof content === 'string' ? new Blob([content], { type: entry.type }) : content
	try {
		await saveStored(contentKey(id), blob)
	} catch {
		reportFull()
		return false
	}
	update(id, { size: blob.size, modified: Date.now(), sample: undefined })
	return true
}

export function renameEntry(id: string, name: string): boolean {
	const entry = entryOf(id)
	const cleaned = cleanName(name)
	if (entry === undefined || cleaned === '' || cleaned === entry.name) return false
	update(id, { name: uniqueName(entries(), entry.parent, cleaned, id), modified: Date.now(), ...(entry.kind === 'file' && typeOfName(cleaned) !== '' ? { type: typeOfName(cleaned) } : {}) })
	return true
}

export function moveEntries(ids: readonly string[], folder: string): number {
	if (!isFolder(folder)) return 0
	const moving = ids.filter((id) => entryOf(id) !== undefined && entryOf(id)!.parent !== folder && id !== DESKTOP && !isInside(entries(), folder, id))
	for (const id of moving) update(id, { parent: folder, trashedFrom: undefined, name: uniqueName(entries(), folder, entryOf(id)!.name, id) })
	return moving.length
}

export async function copyEntry(id: string, folder: string): Promise<TEntry | undefined> {
	const entry = entryOf(id)
	if (entry === undefined || !isFolder(folder)) return undefined
	if (entry.kind === 'file') {
		const content = await readContent(id)
		return content === undefined ? undefined : createFile(folder, entry.name, content)
	}
	if (isInside(entries(), folder, id)) return undefined
	const children = childrenOf(entries(), id)
	const copy = createFolder(folder, entry.name)
	for (const child of children) await copyEntry(child.id, copy.id)
	return copy
}

export function trashEntries(ids: readonly string[]): number {
	const removed = ids.filter((id) => entryOf(id) !== undefined && id !== DESKTOP && !isInside(entries(), id, TRASH))
	for (const id of removed) update(id, { trashedFrom: entryOf(id)!.parent, parent: TRASH })
	return removed.length
}

export function restoreEntries(ids: readonly string[]): number {
	const restored = ids.filter((id) => entryOf(id)?.parent === TRASH)
	for (const id of restored) {
		const home = entryOf(id)!.trashedFrom ?? ROOT
		const parent = isFolder(home) && !isInside(entries(), home, TRASH) ? home : ROOT
		update(id, { parent, trashedFrom: undefined, name: uniqueName(entries(), parent, entryOf(id)!.name, id) })
	}
	return restored.length
}

export function deleteForever(ids: readonly string[]): number {
	const doomed = new Set(ids.flatMap((id) => [id, ...descendantsOf(entries(), id).map((entry) => entry.id)]))
	const files = entries().filter((entry) => doomed.has(entry.id) && entry.kind === 'file')
	entries.set(entries().filter((entry) => !doomed.has(entry.id)))
	files.forEach((file) => void removeStored(contentKey(file.id)).catch(() => undefined))
	return doomed.size
}

export const emptyTrash = (): number => deleteForever(childrenOf(entries(), TRASH).map((entry) => entry.id))

export async function importFiles(files: Iterable<File>, folder: string): Promise<number> {
	let imported = 0
	for (const file of files) if ((await createFile(folder, file.name, file)) !== undefined) imported += 1
	return imported
}

export const locationName = (id: string): string => ancestorsOf(entries(), id).at(-1)?.name ?? ''
