import { computed, signal } from '@lotexiu/typescript'
import { notify } from './notifications'
import { isBoolean, isOneOf, persistedSignal } from './persisted'
import { deskArea } from './viewport'

export type TShortcut = {
	readonly id: string
	readonly label: string
	readonly appId?: string
	readonly url?: string
	readonly x: number
	readonly y: number
}

export type TIconSize = 'small' | 'medium' | 'large'

export type TIconFlow = 'columns' | 'rows'

export type TIconCell = { readonly width: number; readonly height: number; readonly glyph: number }

export type TDirection = 'left' | 'right' | 'up' | 'down'

export const ICON_SIZES: Readonly<Record<TIconSize, TIconCell>> = {
	small: { width: 78, height: 80, glyph: 24 },
	medium: { width: 92, height: 92, glyph: 30 },
	large: { width: 116, height: 114, glyph: 40 },
}

export const ICON_SIZE_KEYS = Object.keys(ICON_SIZES) as TIconSize[]

export const ICON_FLOWS: readonly TIconFlow[] = ['columns', 'rows']

const GRID_MARGIN = 14

export const shortcutIconSize = persistedSignal<TIconSize>('atlas.shortcuts.size', 'medium', isOneOf(ICON_SIZE_KEYS))

export const shortcutSnap = persistedSignal('atlas.shortcuts.snap', true, isBoolean)

export const shortcutFlow = persistedSignal<TIconFlow>('atlas.shortcuts.flow', 'columns', isOneOf(ICON_FLOWS))

export const iconCell = computed(() => ICON_SIZES[shortcutIconSize()])

const DEFAULT_APP_IDS = ['vitrine', 'monitor', 'temas', 'papel-de-parede', 'equalizador', 'navegador', 'criador', 'janelas', 'configuracoes', 'feedback', 'ajuda', 'arquivos', 'camera', 'terminal']

export const DEFAULT_LABELS: Readonly<Record<string, string>> = {
	vitrine: 'Vitrine',
	monitor: 'Monitor de recursos',
	temas: 'Temas',
	'papel-de-parede': 'Papel de parede',
	equalizador: 'Equalizador',
	navegador: 'Navegador',
	criador: 'Criador de apps',
	janelas: 'Janelas',
	configuracoes: 'Configurações',
	feedback: 'Enviar feedback',
	ajuda: 'Ajuda',
	arquivos: 'Arquivos',
	camera: 'Câmera',
	terminal: 'Terminal',
}

type TPoint = { readonly x: number; readonly y: number }
type TArea = { readonly width: number; readonly height: number }

const clamp = (value: number, maximum: number) => Math.min(Math.max(0, value), Math.max(0, maximum))

const rowsIn = (areaHeight: number, cell: TIconCell) => Math.max(1, Math.floor((areaHeight - GRID_MARGIN) / cell.height))

const columnsIn = (areaWidth: number, cell: TIconCell) => Math.max(1, Math.floor((areaWidth - GRID_MARGIN) / cell.width))

function gridPosition(index: number, area: TArea): TPoint {
	const cell = iconCell()
	if (shortcutFlow() === 'rows') {
		const columns = columnsIn(area.width, cell)
		return { x: GRID_MARGIN + (index % columns) * cell.width, y: GRID_MARGIN + Math.floor(index / columns) * cell.height }
	}
	const rows = rowsIn(area.height, cell)
	return { x: GRID_MARGIN + Math.floor(index / rows) * cell.width, y: GRID_MARGIN + (index % rows) * cell.height }
}

const overlaps = (first: TPoint, second: TPoint) => Math.abs(first.x - second.x) < iconCell().width / 2 && Math.abs(first.y - second.y) < iconCell().height / 2

const fits = (point: TPoint, area: TArea) => point.x <= area.width - iconCell().width && point.y <= area.height - iconCell().height

const gridCells = (area: TArea) => Array.from({ length: rowsIn(area.height, iconCell()) * columnsIn(area.width, iconCell()) }, (_unused, index) => gridPosition(index, area))

const freeCellsIn = (area: TArea, taken: readonly TPoint[]): TPoint[] => gridCells(area).filter((cell) => !taken.some((other) => overlaps(other, cell)))

const distanceBetween = (first: TPoint, second: TPoint) => Math.hypot(first.x - second.x, first.y - second.y)

const nearestFreeCell = (point: TPoint, area: TArea, taken: readonly TPoint[]) => freeCellsIn(area, taken).sort((first, second) => distanceBetween(first, point) - distanceBetween(second, point))[0]

function placeWithin(list: readonly TShortcut[], area: TArea): readonly TShortcut[] {
	const placed: TPoint[] = list.filter((shortcut) => fits(shortcut, area))
	return list.map((shortcut) => {
		if (fits(shortcut, area)) return shortcut
		const cell = freeCellsIn(area, placed)[0] ?? { x: clamp(shortcut.x, area.width - iconCell().width), y: clamp(shortcut.y, area.height - iconCell().height) }
		placed.push(cell)
		return { ...shortcut, ...cell }
	})
}

function defaultShortcuts(): readonly TShortcut[] {
	const area = deskArea()
	return DEFAULT_APP_IDS.map((appId, index) => ({ id: appId, appId, label: DEFAULT_LABELS[appId], ...gridPosition(index, area) }))
}

const isShortcutList = (stored: unknown): boolean => Array.isArray(stored) && stored.every((entry) => typeof entry?.id === 'string' && typeof entry?.label === 'string' && typeof entry?.x === 'number' && typeof entry?.y === 'number')

export const shortcuts = persistedSignal<readonly TShortcut[]>('atlas.shortcuts', defaultShortcuts(), isShortcutList)

export const placedShortcuts = computed(() => placeWithin(shortcuts(), deskArea()))

export const selectedShortcuts = signal<ReadonlySet<string>>(new Set())

function place(positions: ReadonlyMap<string, TPoint>): void {
	shortcuts.update((list) => list.map((shortcut) => ({ ...shortcut, ...positions.get(shortcut.id) })))
}

export function moveShortcuts(ids: ReadonlySet<string>, deltaX: number, deltaY: number, area: TArea): void {
	const moved = placedShortcuts().filter((shortcut) => ids.has(shortcut.id))
	if (moved.length === 0) return
	const within = (delta: number, coordinates: readonly number[], maximum: number) => Math.min(Math.max(delta, -Math.min(...coordinates)), Math.max(0, maximum - Math.max(...coordinates)))
	const horizontal = within(deltaX, moved.map((shortcut) => shortcut.x), area.width - iconCell().width)
	const vertical = within(deltaY, moved.map((shortcut) => shortcut.y), area.height - iconCell().height)
	if (horizontal === 0 && vertical === 0) return
	place(new Map(moved.map((shortcut) => [shortcut.id, { x: shortcut.x + horizontal, y: shortcut.y + vertical }])))
}

export function settleShortcuts(ids: ReadonlySet<string>, area: TArea): void {
	const taken: TPoint[] = placedShortcuts().filter((shortcut) => !ids.has(shortcut.id))
	const positions = new Map<string, TPoint>()
	for (const shortcut of placedShortcuts().filter((candidate) => ids.has(candidate.id))) {
		const needsCell = shortcutSnap() || taken.some((other) => overlaps(other, shortcut))
		const cell = needsCell ? nearestFreeCell(shortcut, area, taken) : undefined
		if (cell !== undefined && (cell.x !== shortcut.x || cell.y !== shortcut.y)) positions.set(shortcut.id, cell)
		taken.push(cell ?? shortcut)
	}
	if (positions.size > 0) place(positions)
}

export function alignShortcuts(area: TArea): void {
	const ordered = [...placedShortcuts()].sort((first, second) => (shortcutFlow() === 'rows' ? first.y - second.y || first.x - second.x : first.x - second.x || first.y - second.y))
	const taken: TPoint[] = []
	const positions = new Map<string, TPoint>()
	for (const shortcut of ordered) {
		const cell = nearestFreeCell(shortcut, area, taken) ?? shortcut
		positions.set(shortcut.id, cell)
		taken.push(cell)
	}
	place(positions)
}

export function shortcutInDirection(fromId: string, direction: TDirection): string | undefined {
	const list = placedShortcuts()
	const origin = list.find((shortcut) => shortcut.id === fromId)
	if (origin === undefined) return list[0]?.id
	const horizontal = direction === 'left' || direction === 'right'
	const sign = direction === 'right' || direction === 'down' ? 1 : -1
	let best: { readonly id: string; readonly score: number } | undefined
	for (const candidate of list) {
		const along = ((horizontal ? candidate.x - origin.x : candidate.y - origin.y) * sign)
		const across = Math.abs(horizontal ? candidate.y - origin.y : candidate.x - origin.x)
		if (candidate.id === fromId || along <= 0) continue
		const score = along + across * 2
		if (best === undefined || score < best.score) best = { id: candidate.id, score }
	}
	return best?.id
}

export function renameShortcut(id: string, label: string): void {
	const trimmed = label.trim()
	if (trimmed === '') return
	shortcuts.update((list) => list.map((shortcut) => (shortcut.id === id ? { ...shortcut, label: trimmed } : shortcut)))
}

export function addShortcut(shortcut: Omit<TShortcut, 'id' | 'x' | 'y'>, area: TArea): void {
	const id = `${shortcut.appId ?? 'link'}-${Date.now()}`
	const cell = freeCellsIn(area, placedShortcuts())[0] ?? { x: GRID_MARGIN, y: GRID_MARGIN }
	shortcuts.update((list) => [...list, { ...shortcut, id, ...cell }])
	notify('Atalho criado', `${shortcut.label} está na área de trabalho.`)
}

export function removeShortcuts(ids: ReadonlySet<string>): void {
	shortcuts.update((list) => list.filter((shortcut) => !ids.has(shortcut.id)))
	selectedShortcuts.set(new Set())
}

export function arrangeShortcuts(area: TArea): void {
	shortcuts.update((list) => list.map((shortcut, index) => ({ ...shortcut, ...gridPosition(index, area) })))
}

export function restoreDefaultShortcuts(): void {
	shortcuts.set(defaultShortcuts())
}

shortcutIconSize.subscribe(() => alignShortcuts(deskArea()))
shortcutFlow.subscribe(() => arrangeShortcuts(deskArea()))
shortcutSnap.subscribe(() => {
	if (shortcutSnap()) alignShortcuts(deskArea())
})
