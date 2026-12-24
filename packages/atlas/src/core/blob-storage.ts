import './pending-reset'
import { WALLPAPER_DATABASE } from './declarations'

function openDatabase(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const request = indexedDB.open(WALLPAPER_DATABASE.NAME, 1)
		request.onupgradeneeded = () => request.result.createObjectStore(WALLPAPER_DATABASE.STORE)
		request.onsuccess = () => resolve(request.result)
		request.onerror = () => reject(request.error)
	})
}

async function runRequest<Result>(mode: IDBTransactionMode, perform: (store: IDBObjectStore) => IDBRequest<Result>): Promise<Result> {
	const database = await openDatabase()
	try {
		return await new Promise<Result>((resolve, reject) => {
			const request = perform(database.transaction(WALLPAPER_DATABASE.STORE, mode).objectStore(WALLPAPER_DATABASE.STORE))
			request.onsuccess = () => resolve(request.result)
			request.onerror = () => reject(request.error)
		})
	} finally {
		database.close()
	}
}

export function saveStored<Value>(key: string, value: Value): Promise<void> {
	return runRequest('readwrite', (store) => store.put(value, key)).then(() => undefined)
}

export function loadStored<Value>(key: string): Promise<Value | undefined> {
	return runRequest<Value | undefined>('readonly', (store) => store.get(key))
}

export function removeStored(key: string): Promise<void> {
	return runRequest('readwrite', (store) => store.delete(key)).then(() => undefined)
}
