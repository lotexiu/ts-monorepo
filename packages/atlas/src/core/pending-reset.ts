import { WALLPAPER_DATABASE } from './declarations'

export type TResetKind = 'settings' | 'everything'

const PENDING_KEY = 'atlas.pending-reset'
const PREFIX = 'atlas.'
const CONTENT_KEYS: readonly string[] = ['atlas.account', 'atlas.files', 'atlas.greeted', 'atlas.images.open', 'atlas.notes.open', 'atlas.userApps', 'atlas.userApps.draft']

export function keysToErase(kind: TResetKind, keys: readonly string[]): readonly string[] {
	return keys.filter((key) => key.startsWith(PREFIX) && (kind === 'everything' || !CONTENT_KEYS.includes(key)))
}

export function requestReset(kind: TResetKind): void {
	sessionStorage.setItem(PENDING_KEY, kind)
	location.reload()
}

function eraseWallpaper(): void {
	const opening = indexedDB.open(WALLPAPER_DATABASE.NAME, 1)
	opening.onupgradeneeded = () => opening.result.createObjectStore(WALLPAPER_DATABASE.STORE)
	opening.onsuccess = () => {
		opening.result.transaction(WALLPAPER_DATABASE.STORE, 'readwrite').objectStore(WALLPAPER_DATABASE.STORE).delete(WALLPAPER_DATABASE.CURRENT_KEY)
		opening.result.close()
	}
}

function applyPendingReset(): void {
	try {
		const kind = sessionStorage.getItem(PENDING_KEY)
		if (kind !== 'settings' && kind !== 'everything') return
		sessionStorage.removeItem(PENDING_KEY)
		keysToErase(kind, Object.keys(localStorage)).forEach((key) => localStorage.removeItem(key))
		if (kind === 'settings') return eraseWallpaper()
		keysToErase(kind, Object.keys(sessionStorage)).forEach((key) => sessionStorage.removeItem(key))
		indexedDB.deleteDatabase(WALLPAPER_DATABASE.NAME)
	} catch {
		return
	}
}

if (typeof window !== 'undefined') applyPendingReset()
