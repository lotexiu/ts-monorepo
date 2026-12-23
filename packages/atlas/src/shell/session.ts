import { APP_BY_ID } from '../apps/registry'
import { describeWindow, parseInstanceId, windowDesk } from '../core/desk'
import type { TSnapZone } from '@lotexiu/typescript'
import type { TFramework } from '../core/framework'
import { isBoolean, persistedSignal } from '../core/persisted'
import type { TDeskSnapshot, TWindowSnapshot } from '../core/windows/types'

const EMPTY_SESSION: TDeskSnapshot = { workspace: '', windows: [] }
const ZONES: readonly TSnapZone[] = ['left', 'right', 'top-left', 'top-right', 'bottom-left', 'bottom-right']
const STATES: readonly unknown[] = ['normal', 'maximized', 'minimized']

export const reopenWindows = persistedSignal<boolean>('atlas.session.reopen', true, isBoolean)

const isRecord = (stored: unknown): stored is Readonly<Record<string, unknown>> => typeof stored === 'object' && stored !== null

const isRect = (stored: unknown): boolean => isRecord(stored) && [stored.x, stored.y, stored.width, stored.height].every(Number.isFinite)

const isWindowSnapshot = (stored: unknown): stored is TWindowSnapshot =>
	isRecord(stored) && typeof stored.id === 'string' && typeof stored.workspace === 'string' && isRect(stored.rect) && STATES.includes(stored.state) && (stored.zone === undefined || (ZONES as readonly unknown[]).includes(stored.zone))

export const isDeskSnapshot = (stored: unknown): boolean => isRecord(stored) && typeof stored.workspace === 'string' && Array.isArray(stored.windows) && stored.windows.every(isWindowSnapshot) && (stored.taskOrder === undefined || (Array.isArray(stored.taskOrder) && stored.taskOrder.every((id) => typeof id === 'string')))

function describeStoredWindow(id: string) {
	const { appId, instance } = parseInstanceId(id)
	const app = APP_BY_ID.get(appId)
	if (app === undefined || app.category === 'meus' || !Number.isInteger(instance) || instance < 1 || (instance > 1 && app.severalWindows !== true)) return undefined
	return describeWindow(app, instance)
}

export function startSession(framework: TFramework['id']): void {
	const stored = persistedSignal<TDeskSnapshot>(`atlas.session.${framework}`, EMPTY_SESSION, isDeskSnapshot)
	const remember = () => stored.set(reopenWindows() ? windowDesk.snapshot() : EMPTY_SESSION)
	if (reopenWindows()) windowDesk.reopen(stored(), describeStoredWindow)
	remember()
	windowDesk.snapshot.subscribe(remember)
	reopenWindows.subscribe(remember)
}
