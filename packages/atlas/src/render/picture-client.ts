import type { TCanvasSize } from '@lotexiu/dom'
import type { TThemeMode } from '@lotexiu/typescript'
import { createPictureWorker } from './create-worker'
import type { TPictureRequest, TPictureResponse } from './picture'

const LARGE_WIDTH = 1000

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

export function requestPicture(program: string, mode: TThemeMode, { width, height }: TCanvasSize): Promise<ImageBitmap | undefined> {
	const key = `${program}:${mode}:${width}x${height}`
	const known = pictures.get(key)
	if (known !== undefined) return known
	if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return Promise.resolve(undefined)
	const large = width >= LARGE_WIDTH
	const picture = askWorker({ key, program, mode, width, height, detail: large ? 1 : undefined })
	if (!large) pictures.set(key, picture)
	return picture
}
