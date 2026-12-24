import { computed, FunctionUtils, signal } from '@lotexiu/typescript'
import { notify } from '../../core/notifications'
import { persistedSignal } from '../../core/persisted'
import { DOCUMENTS } from '../../system/files/samples'
import { createFile, ensureFolder, entries, readText, trashEntries, writeContent } from '../../system/files/store'
import { isText, isTrashed, ROOT, sortEntries } from '../../system/files/tree'

export type TNoteStatus = 'saved' | 'pending' | 'loading'

export const NOTE_STATUS_LABELS: Readonly<Record<TNoteStatus, string>> = { saved: 'Salvo', pending: 'Salvando…', loading: 'Abrindo…' }

const SAVE_DELAY = 600

const isOptionalText = (stored: unknown): boolean => typeof stored === 'string'

export const openNoteId = persistedSignal<string>('atlas.notes.open', 'exemplo-welcome', isOptionalText)
export const noteText = signal('')
export const noteStatus = signal<TNoteStatus>('saved')

export const noteList = computed(() => sortEntries(entries().filter((entry) => isText(entry) && !isTrashed(entries(), entry.id)), 'modified'))

export const openNote = computed(() => noteList().find((entry) => entry.id === openNoteId()))

export const noteSummary = computed(() => {
	const text = noteText()
	const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length
	return `${text.split('\n').length} linhas · ${words} palavras · ${[...text].length} caracteres`
})

let loadedId: string | undefined

const save = FunctionUtils.debounce(async () => {
	const id = loadedId
	const text = noteText()
	if (id === undefined || noteStatus() !== 'pending') return
	await writeContent(id, text)
	if (loadedId === id && noteText() === text) noteStatus.set('saved')
}, SAVE_DELAY)

if (typeof window !== 'undefined') window.addEventListener('pagehide', () => save.flush())

export async function showNote(id: string): Promise<void> {
	if (loadedId === id) return
	save.flush()
	openNoteId.set(id)
	loadedId = undefined
	noteStatus.set('loading')
	const text = (await readText(id)) ?? ''
	if (openNoteId() !== id) return
	noteText.set(text)
	loadedId = id
	noteStatus.set('saved')
}

export function typeNote(text: string): void {
	if (loadedId === undefined) return
	noteText.set(text)
	noteStatus.set('pending')
	save()
}

export async function createNote(): Promise<void> {
	const note = await createFile(ensureFolder(DOCUMENTS, 'Documentos', ROOT), 'Sem título.txt', '')
	if (note !== undefined) await showNote(note.id)
}

export function removeNote(): void {
	const current = openNote()
	if (current === undefined) return
	save.flush()
	trashEntries([current.id])
	notify('Foi para a lixeira', current.name)
	loadedId = undefined
	resumeNotes()
}

export function resumeNotes(): void {
	const id = (openNote() ?? noteList()[0])?.id
	if (id !== undefined) void showNote(id)
}
