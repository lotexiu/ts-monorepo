import type { TThemeMode } from '@lotexiu/typescript'
import { PROGRAMS } from '../../render/programs/registry'
import { drawPicture } from '../../render/picture'
import type { TPictureRequest, TPictureResponse } from '../../render/picture'
import { createPictureWorker } from '../../render/create-worker'
import { backdropOf, frameMarkup } from '../../themes/backdrops'
import type { TStyleInfo } from '../../themes/types'

export const INITIAL_PREVIEW_COUNT = 3
export const PREVIEW_HEIGHT = 150

const PICTURE_SIZE = { width: 480, height: 300 }

const pictures = new Map<string, Promise<ImageBitmap | undefined>>()
const waiting = new Map<string, (picture: ImageBitmap | undefined) => void>()
let worker: Worker | undefined

function askWorker(request: TPictureRequest): Promise<ImageBitmap | undefined> {
	return new Promise((resolve) => {
		waiting.set(request.key, resolve)
		if (worker === undefined) {
			worker = createPictureWorker()
			worker.onmessage = (event: MessageEvent<TPictureResponse>) => {
				waiting.get(event.data.key)?.(event.data.picture)
				waiting.delete(event.data.key)
			}
			worker.onerror = () => {
				waiting.forEach((settle) => settle(undefined))
				waiting.clear()
			}
		}
		worker.postMessage(request)
	})
}

function pictureOf(program: string, mode: TThemeMode): Promise<ImageBitmap | undefined> {
	const key = `${program}:${mode}`
	const known = pictures.get(key)
	if (known !== undefined) return known
	const request = { key, program, mode, ...PICTURE_SIZE }
	const picture = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' ? Promise.resolve(undefined) : askWorker(request)
	pictures.set(key, picture)
	return picture
}

export function mountPreview(host: HTMLElement, style: TStyleInfo, mode: TThemeMode): () => void {
	const backdropHost = host.querySelector<HTMLElement>('.preview-backdrop')
	const frameHost = host.querySelector<HTMLElement>('.preview-frame')
	const stopBackdrop = backdropHost === null ? undefined : mountBackdrop(backdropHost, style.backdrop, mode)
	const window = frameHost?.parentElement ?? undefined
	const frame = window === undefined ? undefined : frameMarkup(style.frame, window.offsetWidth, window.offsetHeight, `preview-${style.id}`)
	if (frameHost !== null && window !== undefined && frame !== undefined) {
		frameHost.innerHTML = frame
		window.dataset.framed = ''
	}
	return () => {
		stopBackdrop?.()
		frameHost?.replaceChildren()
	}
}

function mountBackdrop(host: HTMLElement, identifier: string | undefined, mode: TThemeMode): () => void {
	const backdrop = backdropOf(identifier, mode)
	let disposed = false
	if (backdrop?.kind === 'markup') host.innerHTML = backdrop.markup
	if (backdrop?.kind === 'canvas') {
		const canvas = host.ownerDocument.createElement('canvas')
		Object.assign(canvas, PICTURE_SIZE)
		canvas.className = 'preview-picture'
		if (backdrop.wrapperClass !== undefined) host.classList.add(backdrop.wrapperClass)
		if (backdrop.opacity !== undefined) canvas.style.opacity = String(backdrop.opacity)
		host.append(canvas)
		pictureOf(backdrop.program, mode).then((picture) => {
			if (disposed) return
			const context = canvas.getContext('2d')
			if (context === null) return
			if (picture !== undefined) context.drawImage(picture, 0, 0)
			else drawPicture(context, PROGRAMS.get(backdrop.program), mode, PICTURE_SIZE)
		})
	}
	return () => {
		disposed = true
		if (backdrop?.kind === 'canvas' && backdrop.wrapperClass !== undefined) host.classList.remove(backdrop.wrapperClass)
		host.replaceChildren()
	}
}
