import { signal } from '@lotexiu/typescript'
import type { TAppDefinition } from '../core/types'

export const appList = signal<readonly TAppDefinition[]>([])
export const APP_BY_ID = new Map<string, TAppDefinition>()

export function registerApps(definitions: readonly TAppDefinition[]): void {
	const unknown = definitions.filter((definition) => !APP_BY_ID.has(definition.id))
	unknown.forEach((definition) => APP_BY_ID.set(definition.id, definition))
	if (unknown.length > 0) appList.set([...appList(), ...unknown])
}

export function unregisterApp(id: string): void {
	APP_BY_ID.delete(id)
	appList.set(appList().filter((definition) => definition.id !== id))
}
