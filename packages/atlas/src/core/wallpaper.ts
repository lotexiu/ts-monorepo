import { ColorExtractionUtils, signal } from '@lotexiu/typescript'
import type { TExtractedColor } from '@lotexiu/typescript'
import { ImageUtils } from '@lotexiu/dom'
import { chooseAccent } from '../themes/engine'
import { loadStored, removeStored, saveStored } from './blob-storage'
import { STORAGE_KEYS, WALLPAPER_DATABASE, WALLPAPER_DEFAULTS } from './declarations'

export type TWallpaper = { readonly kind: 'image' | 'video'; readonly name: string; readonly url: string }

type TStoredWallpaper = { readonly blob: Blob; readonly name: string; readonly kind: TWallpaper['kind'] }

type TWallpaperSettings = { readonly enabled: boolean; readonly dim: number; readonly blur: number; readonly fit: string; readonly following: boolean }

export const wallpaper = signal<TWallpaper | undefined>(undefined)
export const wallpaperEnabled = signal(true)
export const wallpaperDim = signal<number>(WALLPAPER_DEFAULTS.DIM)
export const wallpaperBlur = signal<number>(WALLPAPER_DEFAULTS.BLUR)
export const wallpaperFit = signal<string | undefined>(WALLPAPER_DEFAULTS.FIT)
export const wallpaperFollowing = signal(true)
export const wallpaperColors = signal<readonly TExtractedColor[]>([])
export const wallpaperAnalyzing = signal(false)
export const wallpaperProblem = signal<string | undefined>(undefined)

function kindOf(file: Blob): TWallpaper['kind'] | undefined {
	if (file.type.startsWith('video/')) return 'video'
	if (file.type.startsWith('image/')) return 'image'
	return undefined
}

function waitForEvent(target: EventTarget, name: string): Promise<void> {
	return new Promise((resolve, reject) => {
		target.addEventListener(name, () => resolve(), { once: true })
		target.addEventListener('error', () => reject(new Error('Não foi possível ler o arquivo.')), { once: true })
	})
}

function withTimeout<Result>(work: Promise<Result>): Promise<Result> {
	return Promise.race([work, new Promise<never>((_resolve, reject) => setTimeout(() => reject(new Error('Demorou demais para ler o arquivo.')), WALLPAPER_DEFAULTS.ANALYSIS_TIMEOUT_MILLISECONDS))])
}

async function readImagePixels(url: string): Promise<Uint8ClampedArray[]> {
	const image = new Image()
	const loaded = waitForEvent(image, 'load')
	image.src = url
	await loaded
	const pixels = ImageUtils.readPixels(image, { maximumSide: WALLPAPER_DEFAULTS.ANALYSIS_SIDE })
	return pixels === undefined ? [] : [pixels.data]
}

async function readVideoPixels(url: string): Promise<Uint8ClampedArray[]> {
	const video = document.createElement('video')
	video.muted = true
	video.preload = 'auto'
	const ready = waitForEvent(video, 'loadeddata')
	video.src = url
	try {
		await ready
		const frames: Uint8ClampedArray[] = []
		const duration = Number.isFinite(video.duration) ? video.duration : 0
		for (const position of WALLPAPER_DEFAULTS.VIDEO_FRAME_POSITIONS) {
			if (duration > 0) {
				const seeked = waitForEvent(video, 'seeked')
				video.currentTime = duration * position
				await seeked
			}
			const pixels = ImageUtils.readPixels(video, { maximumSide: WALLPAPER_DEFAULTS.ANALYSIS_SIDE })
			if (pixels !== undefined) frames.push(pixels.data)
			if (duration === 0) break
		}
		return frames
	} finally {
		video.removeAttribute('src')
		video.load()
	}
}

function joinPixels(frames: readonly Uint8ClampedArray[]): Uint8ClampedArray {
	const joined = new Uint8ClampedArray(frames.reduce((total, frame) => total + frame.length, 0))
	let offset = 0
	for (const frame of frames) {
		joined.set(frame, offset)
		offset += frame.length
	}
	return joined
}

export async function analyzeWallpaper(current: TWallpaper): Promise<void> {
	wallpaperAnalyzing.set(true)
	wallpaperProblem.set(undefined)
	try {
		const frames = await withTimeout(current.kind === 'video' ? readVideoPixels(current.url) : readImagePixels(current.url))
		if (wallpaper() !== current) return
		const colors = ColorExtractionUtils.extract(joinPixels(frames), { count: WALLPAPER_DEFAULTS.COLOR_COUNT })
		wallpaperColors.set(colors)
		if (wallpaperFollowing()) applySuggestedAccent()
	} catch (error) {
		if (wallpaper() !== current) return
		wallpaperColors.set([])
		wallpaperProblem.set(error instanceof Error ? error.message : 'Falha ao analisar o arquivo.')
	} finally {
		if (wallpaper() === current) wallpaperAnalyzing.set(false)
	}
}

export function suggestedAccent(colors: readonly TExtractedColor[]): TExtractedColor | undefined {
	return ColorExtractionUtils.pickAccent(colors)
}

export function suggestedMode(colors: readonly TExtractedColor[]): 'light' | 'dark' | undefined {
	const lightness = ColorExtractionUtils.averageLightness(colors)
	if (Number.isNaN(lightness)) return undefined
	return lightness > 0.6 ? 'light' : 'dark'
}

export function applySuggestedAccent(): void {
	const accent = suggestedAccent(wallpaperColors())
	if (accent !== undefined) chooseAccent(accent.hex)
}

function replaceWallpaper(next: TWallpaper | undefined): void {
	const previous = wallpaper()
	if (previous !== undefined) URL.revokeObjectURL(previous.url)
	wallpaper.set(next)
}

export async function chooseWallpaperFile(file: File): Promise<void> {
	const kind = kindOf(file)
	if (kind === undefined) {
		wallpaperProblem.set('Escolha uma imagem ou um vídeo.')
		return
	}
	const next: TWallpaper = { kind, name: file.name, url: URL.createObjectURL(file) }
	replaceWallpaper(next)
	wallpaperEnabled.set(true)
	const stored: TStoredWallpaper = { blob: file, name: file.name, kind }
	saveStored(WALLPAPER_DATABASE.CURRENT_KEY, stored).catch(() => wallpaperProblem.set('O navegador não deixou guardar o arquivo; ele some ao recarregar.'))
	await analyzeWallpaper(next)
}

export function clearWallpaper(): void {
	replaceWallpaper(undefined)
	wallpaperColors.set([])
	wallpaperAnalyzing.set(false)
	removeStored(WALLPAPER_DATABASE.CURRENT_KEY).catch(() => undefined)
}

function readSettings(): void {
	try {
		const stored = localStorage.getItem(STORAGE_KEYS.WALLPAPER)
		if (stored === null) return
		const settings = JSON.parse(stored) as Partial<TWallpaperSettings>
		if (typeof settings.enabled === 'boolean') wallpaperEnabled.set(settings.enabled)
		if (typeof settings.dim === 'number') wallpaperDim.set(settings.dim)
		if (typeof settings.blur === 'number') wallpaperBlur.set(settings.blur)
		if (typeof settings.fit === 'string') wallpaperFit.set(settings.fit)
		if (typeof settings.following === 'boolean') wallpaperFollowing.set(settings.following)
	} catch {
		return
	}
}

function writeSettings(): void {
	const settings: TWallpaperSettings = { enabled: wallpaperEnabled(), dim: wallpaperDim(), blur: wallpaperBlur(), fit: wallpaperFit() ?? WALLPAPER_DEFAULTS.FIT, following: wallpaperFollowing() }
	try {
		localStorage.setItem(STORAGE_KEYS.WALLPAPER, JSON.stringify(settings))
	} catch {
		return
	}
}

export function initWallpaper(): () => void {
	readSettings()
	const stops = [wallpaperEnabled, wallpaperDim, wallpaperBlur, wallpaperFit, wallpaperFollowing].map((source) => source.subscribe(writeSettings))
	loadStored<TStoredWallpaper>(WALLPAPER_DATABASE.CURRENT_KEY)
		.then((stored) => {
			if (stored === undefined || wallpaper() !== undefined) return
			const restored: TWallpaper = { kind: stored.kind, name: stored.name, url: URL.createObjectURL(stored.blob) }
			replaceWallpaper(restored)
			return analyzeWallpaper(restored)
		})
		.catch(() => undefined)
	return () => stops.forEach((stop) => stop())
}
