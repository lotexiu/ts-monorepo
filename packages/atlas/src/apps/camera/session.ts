import { computed, signal } from '@lotexiu/typescript'
import { VisibilityUtils } from '@lotexiu/dom'
import { notify } from '../../core/notifications'
import { isBoolean, isOneOf, persistedSignal } from '../../core/persisted'
import { playTune } from '../../core/sounds'
import { CAMERA_FOLDER, PICTURES } from '../../system/files/samples'
import { createFile, ensureFolder, entries } from '../../system/files/store'
import { isTrashed, ROOT } from '../../system/files/tree'
import { canvasBlob } from '../../system/images'
import { drawScene, SCENE_SIZE } from './scene'

export type TCameraState = 'off' | 'starting' | 'live' | 'scene'

export const CAMERA_FILTERS = [
	{ id: 'none', label: 'Natural', filter: 'none' },
	{ id: 'mono', label: 'Preto e branco', filter: 'grayscale(1) contrast(1.15)' },
	{ id: 'sepia', label: 'Antiga', filter: 'sepia(0.75) contrast(0.95) brightness(1.05)' },
	{ id: 'vivid', label: 'Vívida', filter: 'saturate(1.7) contrast(1.1)' },
	{ id: 'cold', label: 'Fria', filter: 'hue-rotate(-18deg) saturate(0.85) brightness(1.05)' },
	{ id: 'pixel', label: 'Pixel', filter: 'saturate(1.3)' },
] as const

export const CAMERA_FILTER_IDS = CAMERA_FILTERS.map((filter) => filter.id)
export const CAMERA_TIMERS = ['0', '3', '10'] as const
export const CAMERA_TIMER_LABELS: Readonly<Record<string, string>> = { '0': 'Na hora', '3': '3 s', '10': '10 s' }

const PIXEL_COLUMNS = 96
const PHOTO_QUALITY = 0.92
const SECOND_MILLISECONDS = 1000
const FLASH_MILLISECONDS = 320

const PROBLEMS: Readonly<Record<string, string>> = {
	NotAllowedError: 'O navegador não liberou a câmera. Dá para liberar no ícone ao lado do endereço.',
	NotFoundError: 'Nenhuma câmera encontrada neste aparelho.',
	NotReadableError: 'A câmera está em uso por outro programa.',
}

export const cameraState = signal<TCameraState>('off')
export const cameraProblem = signal<string | undefined>(undefined)
export const cameraFilter = persistedSignal<string | undefined>('atlas.camera.filter', 'none', isOneOf(CAMERA_FILTER_IDS))
export const cameraTimer = persistedSignal<string | undefined>('atlas.camera.timer', '0', isOneOf(CAMERA_TIMERS))
export const cameraMirror = persistedSignal('atlas.camera.mirror', true, isBoolean)
export const cameraCountdown = signal(0)
export const cameraFlashing = signal(false)

const lastPhotoId = signal<string | undefined>(undefined)

export const lastPhoto = computed(() => entries().find((entry) => entry.id === lastPhotoId() && !isTrashed(entries(), entry.id)))

let stream: MediaStream | undefined
let video: HTMLVideoElement | undefined
let screen: HTMLCanvasElement | undefined
let scene: HTMLCanvasElement | undefined
let request = 0
let countdownTimer: ReturnType<typeof setInterval> | undefined

export async function startCamera(): Promise<void> {
	stopCamera()
	const current = ++request
	cameraState.set('starting')
	try {
		if (navigator.mediaDevices === undefined) throw new DOMException('', 'NotFoundError')
		const opened = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }, audio: false })
		if (current !== request) {
			opened.getTracks().forEach((track) => track.stop())
			return
		}
		stream = opened
		video = document.createElement('video')
		video.muted = true
		video.playsInline = true
		video.srcObject = opened
		await video.play()
		if (current === request) cameraState.set('live')
	} catch (error) {
		if (current !== request) return
		stopCamera()
		cameraProblem.set(PROBLEMS[error instanceof DOMException ? error.name : ''] ?? 'Não deu para ligar a câmera.')
	}
}

export function startScene(): void {
	stopCamera()
	cameraState.set('scene')
}

export function stopCamera(): void {
	request += 1
	cancelCountdown()
	stream?.getTracks().forEach((track) => track.stop())
	stream = undefined
	video = undefined
	cameraProblem.set(undefined)
	cameraState.set('off')
}

function cancelCountdown(): void {
	clearInterval(countdownTimer)
	cameraCountdown.set(0)
}

function currentPicture(): HTMLVideoElement | HTMLCanvasElement | undefined {
	if (cameraState() === 'live') return video
	if (cameraState() !== 'scene') return undefined
	if (scene === undefined) {
		scene = document.createElement('canvas')
		Object.assign(scene, SCENE_SIZE)
	}
	const context = scene.getContext('2d')
	if (context !== null) drawScene(context, performance.now() / SECOND_MILLISECONDS)
	return scene
}

function draw(canvas: HTMLCanvasElement): void {
	const picture = currentPicture()
	const context = canvas.getContext('2d')
	if (picture === undefined || context === null) return
	const width = picture instanceof HTMLVideoElement ? picture.videoWidth : picture.width
	const height = picture instanceof HTMLVideoElement ? picture.videoHeight : picture.height
	if (width === 0 || height === 0) return
	if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
	const pixelated = cameraFilter() === 'pixel'
	context.save()
	if (cameraMirror()) context.setTransform(-1, 0, 0, 1, width, 0)
	context.filter = CAMERA_FILTERS.find((filter) => filter.id === cameraFilter())?.filter ?? 'none'
	const drawnWidth = pixelated ? PIXEL_COLUMNS : width
	const drawnHeight = pixelated ? Math.round((PIXEL_COLUMNS * height) / width) : height
	context.drawImage(picture, 0, 0, drawnWidth, drawnHeight)
	context.restore()
	if (!pixelated) return
	context.imageSmoothingEnabled = false
	context.drawImage(canvas, cameraMirror() ? width - drawnWidth : 0, 0, drawnWidth, drawnHeight, 0, 0, width, height)
}

export function mountCamera(canvas: HTMLCanvasElement): () => void {
	screen = canvas
	let frame = 0
	const loop = () => {
		draw(canvas)
		frame = requestAnimationFrame(loop)
	}
	const stopWatching = VisibilityUtils.whileVisible(canvas, () => {
		loop()
		return () => cancelAnimationFrame(frame)
	})
	return () => {
		stopWatching()
		cancelAnimationFrame(frame)
		screen = undefined
		stopCamera()
	}
}

async function capture(): Promise<void> {
	if (screen === undefined || (cameraState() !== 'live' && cameraState() !== 'scene')) return
	draw(screen)
	const blob = await canvasBlob(screen, 'image/jpeg', PHOTO_QUALITY)
	if (blob === undefined) return
	cameraFlashing.set(true)
	setTimeout(() => cameraFlashing.set(false), FLASH_MILLISECONDS)
	playTune([1400, 900], 'clique da câmera')
	const moment = new Date().toLocaleString('pt-BR').replace(', ', ' ').replaceAll('/', '-').replaceAll(':', 'h')
	const photo = await createFile(ensureFolder(CAMERA_FOLDER, 'Câmera', ensureFolder(PICTURES, 'Imagens', ROOT)), `Foto ${moment}.jpg`, blob)
	if (photo === undefined) return
	lastPhotoId.set(photo.id)
	notify('Foto guardada', `${photo.name} está em Imagens, na pasta Câmera.`)
}

export function takePhoto(): void {
	if (cameraCountdown() > 0) return cancelCountdown()
	const seconds = Number(cameraTimer() ?? 0)
	if (seconds === 0) {
		void capture()
		return
	}
	cameraCountdown.set(seconds)
	countdownTimer = setInterval(() => {
		const remaining = cameraCountdown() - 1
		cameraCountdown.set(remaining)
		if (remaining > 0) return
		clearInterval(countdownTimer)
		void capture()
	}, SECOND_MILLISECONDS)
}
