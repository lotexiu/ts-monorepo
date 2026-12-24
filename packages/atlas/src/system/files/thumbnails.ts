import { iconMarkup } from '../../ui/icons'
import { canvasBlob, readImage } from '../images'
import { createSample } from './samples'
import { readContent } from './store'
import { iconOf, isImage } from './tree'
import type { TEntry } from './types'

const THUMBNAIL_SIDE = 200
const SAMPLE_SIZE = { width: 480, height: 300 }
const THUMBNAIL_QUALITY = 0.82
const ADDRESSES_KEPT = 120

const addresses = new Map<string, Promise<string | undefined>>()

async function createThumbnail(entry: TEntry): Promise<string | undefined> {
	const content = entry.sample === undefined ? await readContent(entry.id) : await createSample(entry.sample, SAMPLE_SIZE)
	const image = content === undefined ? undefined : await readImage(content)
	if (image === undefined) return undefined
	const scale = Math.min(1, THUMBNAIL_SIDE / Math.max(image.width, image.height))
	const canvas = document.createElement('canvas')
	canvas.width = Math.max(1, Math.round(image.width * scale))
	canvas.height = Math.max(1, Math.round(image.height * scale))
	const context = canvas.getContext('2d')
	if (context === null) return undefined
	context.imageSmoothingQuality = 'high'
	context.drawImage(image, 0, 0, canvas.width, canvas.height)
	image.close()
	const blob = await canvasBlob(canvas, 'image/webp', THUMBNAIL_QUALITY)
	return blob === undefined ? undefined : URL.createObjectURL(blob)
}

function forgetOldest(): void {
	const [oldest] = addresses.keys()
	const address = addresses.get(oldest)
	addresses.delete(oldest)
	void address?.then((value) => value !== undefined && URL.revokeObjectURL(value))
}

function thumbnailOf(entry: TEntry): Promise<string | undefined> {
	const key = `${entry.id}:${entry.sample ?? entry.modified}`
	const known = addresses.get(key)
	if (known !== undefined) return known
	const created = createThumbnail(entry).catch(() => undefined)
	addresses.set(key, created)
	if (addresses.size > ADDRESSES_KEPT) forgetOldest()
	return created
}

export function mountThumbnail(host: HTMLElement, entry: TEntry, iconSize: number): () => void {
	host.innerHTML = iconMarkup(iconOf(entry), iconSize)
	host.dataset.kind = entry.kind
	let discarded = false
	if (isImage(entry)) {
		void thumbnailOf(entry).then((address) => {
			if (discarded || address === undefined) return
			const image = document.createElement('img')
			image.src = address
			image.alt = ''
			image.draggable = false
			host.replaceChildren(image)
		})
	}
	return () => {
		discarded = true
	}
}
