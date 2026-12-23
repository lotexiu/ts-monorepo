import { Theme, ThemeStyle } from '@lotexiu/typescript'
import { CssVariableUtils } from '@lotexiu/dom'
import { STORAGE_KEYS } from '../core/declarations'
import { DESK_STYLES } from './styles/definitions'
import type { TStyleInfo } from './types'

const FIRST_STYLE = DESK_STYLES[0]

export const deskTheme = new Theme<ThemeStyle>({ style: FIRST_STYLE.style, mode: 'dark' })

const stylesById = new Map(DESK_STYLES.map((entry) => [entry.style.name, entry]))

export const styleInfos: readonly TStyleInfo[] = DESK_STYLES.map((entry) => entry.style.components as TStyleInfo)

export function currentStyleInfo(): TStyleInfo {
	return deskTheme.components() as TStyleInfo
}

export function selectStyle(id: string): void {
	const entry = stylesById.get(id)
	if (entry === undefined) return
	deskTheme.style.set(entry.style)
}

export function chooseAccent(hex: string | undefined): void {
	const entry = stylesById.get(deskTheme.style().name)
	if (entry === undefined) return
	deskTheme.palettes.set(hex === undefined ? {} : entry.preset.palettes(hex))
	if (hex === undefined) removeStored(STORAGE_KEYS.SEED)
	else writeStored(STORAGE_KEYS.SEED, hex)
}

function readStored(key: string): string | null {
	try {
		return localStorage.getItem(key)
	} catch {
		return null
	}
}

function writeStored(key: string, value: string): void {
	try {
		localStorage.setItem(key, value)
	} catch {
		return
	}
}

function removeStored(key: string): void {
	try {
		localStorage.removeItem(key)
	} catch {
		return
	}
}

function restorePreferences(): void {
	const storedStyle = readStored(STORAGE_KEYS.STYLE)
	if (storedStyle !== null) selectStyle(storedStyle)
	const storedMode = readStored(STORAGE_KEYS.MODE)
	if (storedMode === 'light' || storedMode === 'dark') deskTheme.mode.set(storedMode)
	const storedSeed = readStored(STORAGE_KEYS.SEED)
	if (storedSeed !== null) chooseAccent(storedSeed)
	const storedAdjustments = readStored(STORAGE_KEYS.ADJUSTMENTS)
	if (storedAdjustments === null) return
	try {
		deskTheme.setAdjustments(JSON.parse(storedAdjustments))
	} catch {
		return
	}
}

export function initThemeEngine(): () => void {
	restorePreferences()
	const root = document.documentElement
	const applyDocument = () => {
		root.dataset.style = deskTheme.style().name
		root.dataset.mode = deskTheme.mode()
		root.dataset.animated = String(deskTheme.activeAdjustments().animated)
		root.style.colorScheme = deskTheme.mode()
	}
	applyDocument()
	const stops = [
		CssVariableUtils.bind(root, () => deskTheme.tokens() as Record<string, string>),
		deskTheme.style.subscribe(() => {
			applyDocument()
			writeStored(STORAGE_KEYS.STYLE, deskTheme.style().name)
		}),
		deskTheme.mode.subscribe(() => {
			applyDocument()
			writeStored(STORAGE_KEYS.MODE, deskTheme.mode())
		}),
		deskTheme.activeAdjustments.subscribe(() => {
			applyDocument()
			writeStored(STORAGE_KEYS.ADJUSTMENTS, JSON.stringify(deskTheme.adjustments()))
		}),
	]
	return () => stops.forEach((stop) => stop())
}
