import { StringUtils } from '@lotexiu/typescript'
import type { TEntry, TSortKey } from './types'

export const ROOT = 'root'
export const TRASH = 'trash'
export const ROOT_NAME = 'Início'
export const TRASH_NAME = 'Lixeira'

const FORBIDDEN_CHARACTERS = /[/\\:*?"<>|\u0000-\u001f]/g
const NAME_LIMIT = 80
const KILOBYTE = 1024
const SIZE_UNITS = ['B', 'KB', 'MB', 'GB'] as const
const TEXT_TYPE = 'text/plain'
const TYPES_BY_EXTENSION: Readonly<Record<string, string>> = { txt: TEXT_TYPE, md: 'text/markdown', csv: 'text/csv', json: 'application/json', js: 'text/javascript', ts: 'text/typescript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', pdf: 'application/pdf' }

const plain = (text: string): string => StringUtils.noAccent(text).toLowerCase()

export const findEntry = (entries: readonly TEntry[], id: string): TEntry | undefined => entries.find((entry) => entry.id === id)

export const childrenOf = (entries: readonly TEntry[], parent: string): readonly TEntry[] => entries.filter((entry) => entry.parent === parent)

export function descendantsOf(entries: readonly TEntry[], id: string): readonly TEntry[] {
	return childrenOf(entries, id).flatMap((entry) => [entry, ...descendantsOf(entries, entry.id)])
}

export function ancestorsOf(entries: readonly TEntry[], id: string): readonly TEntry[] {
	const found: TEntry[] = []
	let current = findEntry(entries, id)
	while (current !== undefined) {
		found.unshift(current)
		current = findEntry(entries, current.parent)
	}
	return found
}

export const isInside = (entries: readonly TEntry[], id: string, folder: string): boolean => id === folder || ancestorsOf(entries, id).some((entry) => entry.id === folder || entry.parent === folder)

export const isTrashed = (entries: readonly TEntry[], id: string): boolean => isInside(entries, id, TRASH)

export function pathOf(entries: readonly TEntry[], id: string): string {
	return `/${ancestorsOf(entries, id).map((entry) => entry.name).join('/')}`
}

export function cleanName(name: string): string {
	const cleaned = name.replace(FORBIDDEN_CHARACTERS, '').trim().slice(0, NAME_LIMIT)
	return /^\.+$/.test(cleaned) ? '' : cleaned
}

export function splitName(name: string): readonly [base: string, extension: string] {
	const dot = name.lastIndexOf('.')
	return dot <= 0 ? [name, ''] : [name.slice(0, dot), name.slice(dot)]
}

export function uniqueName(entries: readonly TEntry[], parent: string, name: string, ignoredId?: string): string {
	const taken = new Set(childrenOf(entries, parent).filter((entry) => entry.id !== ignoredId).map((entry) => plain(entry.name)))
	if (!taken.has(plain(name))) return name
	const [base, extension] = splitName(name)
	let copy = 2
	while (taken.has(plain(`${base} (${copy})${extension}`))) copy += 1
	return `${base} (${copy})${extension}`
}

export function resolvePath(entries: readonly TEntry[], from: string, path: string): string | undefined {
	let current = path.startsWith('/') || path.startsWith('~') ? ROOT : from
	for (const part of path.replace(/^~/, '').split('/')) {
		if (part === '' || part === '.') continue
		if (part === '..') {
			current = findEntry(entries, current)?.parent ?? ROOT
			continue
		}
		const child = childrenOf(entries, current).find((entry) => plain(entry.name) === plain(part))
		if (child === undefined) return undefined
		current = child.id
	}
	return current
}

export function sortEntries(entries: readonly TEntry[], key: TSortKey): readonly TEntry[] {
	const byName = (left: TEntry, right: TEntry) => left.name.localeCompare(right.name, 'pt-BR', { numeric: true })
	const compare = { name: byName, modified: (left: TEntry, right: TEntry) => right.modified - left.modified, size: (left: TEntry, right: TEntry) => right.size - left.size }[key]
	return [...entries].sort((left, right) => Number(right.kind === 'folder') - Number(left.kind === 'folder') || compare(left, right) || byName(left, right))
}

export function searchEntries(entries: readonly TEntry[], query: string): readonly TEntry[] {
	const words = plain(query).split(' ').filter((word) => word !== '')
	if (words.length === 0) return []
	return entries.filter((entry) => words.every((word) => plain(entry.name).includes(word)) && !isTrashed(entries, entry.id))
}

export const typeOfName = (name: string): string => TYPES_BY_EXTENSION[splitName(name)[1].slice(1).toLowerCase()] ?? ''

export const isImage = ({ kind, type }: TEntry): boolean => kind === 'file' && type.startsWith('image/')

export const isMedia = ({ kind, type }: TEntry): boolean => kind === 'file' && (type.startsWith('video/') || type.startsWith('audio/'))

export const isText = ({ kind, type }: TEntry): boolean => kind === 'file' && (type.startsWith('text/') || type === 'application/json')

export function iconOf(entry: TEntry): string {
	if (entry.kind === 'folder') return 'Folder'
	if (isImage(entry)) return 'Image'
	if (entry.type.startsWith('audio/')) return 'Music'
	if (entry.type.startsWith('video/')) return 'Film'
	return isText(entry) ? 'FileText' : 'File'
}

export function sizeLabel(bytes: number): string {
	let value = bytes
	let unit = 0
	while (value >= KILOBYTE && unit < SIZE_UNITS.length - 1) {
		value /= KILOBYTE
		unit += 1
	}
	return `${value.toLocaleString('pt-BR', { maximumFractionDigits: unit === 0 ? 0 : 1 })} ${SIZE_UNITS[unit]}`
}
