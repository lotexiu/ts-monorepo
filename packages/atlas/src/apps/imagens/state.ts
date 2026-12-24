import { computed, signal } from '@lotexiu/typescript'
import type { PanZoom } from '@lotexiu/typescript'
import { FileUtils } from '@lotexiu/dom'
import { chooseWallpaperFile } from '../../core/wallpaper'
import { notify } from '../../core/notifications'
import { persistedSignal } from '../../core/persisted'
import { chooseAvatarImage } from '../../system/account'
import { entries, entryOf, readContent, trashEntries } from '../../system/files/store'
import { isImage, isMedia, isTrashed, sortEntries } from '../../system/files/tree'
import type { TEntry } from '../../system/files/types'

const QUARTER_TURN = 90
const SLIDE_MILLISECONDS = 4000

export const viewedId = persistedSignal<string>('atlas.images.open', 'exemplo-space', (stored) => typeof stored === 'string')
export const viewedAddress = signal<string | undefined>(undefined)
export const viewedRotation = signal(0)
export const viewedLoading = signal(false)
export const slideshow = signal(false)

const isShown = (entry: TEntry): boolean => (isImage(entry) || isMedia(entry)) && !isTrashed(entries(), entry.id)

export const viewed = computed(() => entries().find((entry) => entry.id === viewedId() && isShown(entry)))

export const gallery = computed(() => {
	const folder = viewed()?.parent
	return sortEntries(entries().filter((entry) => isShown(entry) && (folder === undefined || entry.parent === folder)), 'name')
})

export const viewedPosition = computed(() => gallery().findIndex((entry) => entry.id === viewedId()))

export async function showImage(id: string): Promise<void> {
	viewedId.set(id)
	viewedRotation.set(0)
	viewedLoading.set(true)
	const content = await readContent(id)
	if (viewedId() !== id) return
	const previous = viewedAddress()
	viewedAddress.set(content === undefined ? undefined : URL.createObjectURL(content))
	viewedLoading.set(false)
	if (previous !== undefined) URL.revokeObjectURL(previous)
}

export function resumeImages(): void {
	const target = viewed() ?? gallery()[0]
	if (target !== undefined) void showImage(target.id)
	else viewedAddress.set(undefined)
}

export function stepImage(step: number): void {
	const list = gallery()
	if (list.length === 0) return
	void showImage(list[(Math.max(0, viewedPosition()) + step + list.length) % list.length].id)
}

export function rotateImage(turns: number): void {
	viewedRotation.set(viewedRotation() + turns * QUARTER_TURN)
}

export function runSlideshow(): () => void {
	const timer = setInterval(() => slideshow() && stepImage(1), SLIDE_MILLISECONDS)
	return () => {
		clearInterval(timer)
		slideshow.set(false)
	}
}

function isMagnified(view: PanZoom): boolean {
	const [content, viewport, { scale }] = [view.contentSize(), view.viewportSize(), view.value()]
	return content !== undefined && viewport !== undefined && (content.width * scale > viewport.width + 1 || content.height * scale > viewport.height + 1)
}

export function handleImageKey(event: KeyboardEvent, view: PanZoom): void {
	const sideways: Readonly<Record<string, () => void>> = isMagnified(view) ? {} : { ArrowRight: () => stepImage(1), ArrowLeft: () => stepImage(-1) }
	const actions: Readonly<Record<string, () => void>> = { ...sideways, PageDown: () => stepImage(1), PageUp: () => stepImage(-1), r: () => rotateImage(1), R: () => rotateImage(-1), Delete: removeImage }
	const action = actions[event.key]
	if (action === undefined || event.ctrlKey || event.altKey || event.metaKey) return
	event.preventDefault()
	action()
}

export function removeImage(): void {
	const current = viewed()
	if (current === undefined) return
	const next = gallery().length > 1 ? gallery()[(viewedPosition() + 1) % gallery().length] : undefined
	trashEntries([current.id])
	notify('Foi para a lixeira', current.name)
	if (next === undefined) viewedAddress.set(undefined)
	else void showImage(next.id)
}

export async function applyAsWallpaper(id: string): Promise<void> {
	const entry = entryOf(id)
	const content = await readContent(id)
	if (entry === undefined || content === undefined) return
	await chooseWallpaperFile(new File([content], entry.name, { type: entry.type }))
	notify('Papel de parede trocado', entry.name)
}

export async function applyAsAvatar(id: string): Promise<void> {
	const content = await readContent(id)
	if (content !== undefined && (await chooseAvatarImage(content))) notify('Foto de perfil trocada', 'Ela aparece na tela de entrada e no menu iniciar.')
}

export async function downloadEntry(id: string): Promise<void> {
	const entry = entryOf(id)
	const content = await readContent(id)
	if (entry !== undefined && content !== undefined) FileUtils.download(entry.name, content, entry.type)
}
