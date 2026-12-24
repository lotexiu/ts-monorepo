import { computed, signal } from '@lotexiu/typescript'
import { persistedSignal } from '../core/persisted'
import { iconMarkup } from '../ui/icons'
import { createCredential, matchesCredential, passwordsAreSupported } from './credential'
import type { TCredential } from './credential'
import { readImage } from './images'

export type TAccount = { readonly name: string; readonly picture?: string; readonly hint: string; readonly credential?: TCredential }

export const DEFAULT_NAME = 'Visitante'
export const NAME_LIMIT = 32
export const AVATAR_ICONS: readonly string[] = ['Cat', 'Dog', 'Bird', 'Fish', 'Ghost', 'Rocket', 'Leaf', 'Flame']

const ICON_PREFIX = 'icon:'
const IMAGE_PREFIX = 'data:image/'
const PICTURE_SIDE = 192
const PICTURE_QUALITY = 0.86
const AVATAR_ICON_SIZE = 48

const isAccount = (stored: unknown): boolean => {
	const candidate = stored as Partial<TAccount> | null
	return typeof candidate?.name === 'string' && typeof candidate.hint === 'string' && (candidate.picture === undefined || typeof candidate.picture === 'string') && (candidate.credential === undefined || typeof candidate.credential.hash === 'string')
}

export const account = persistedSignal<TAccount>('atlas.account', { name: DEFAULT_NAME, hint: '' }, isAccount, { followOtherTabs: true })

export const hasPassword = computed(() => account().credential !== undefined)
export const accountProblem = signal<string | undefined>(undefined)

export const isAvatarIcon = (picture: string | undefined, icon: string): boolean => picture === `${ICON_PREFIX}${icon}`

export function renameAccount(name: string): void {
	const trimmed = name.trim().slice(0, NAME_LIMIT)
	account.set({ ...account(), name: trimmed === '' ? DEFAULT_NAME : trimmed })
}

export function chooseAvatarIcon(icon: string | undefined): void {
	account.set({ ...account(), picture: icon === undefined ? undefined : `${ICON_PREFIX}${icon}` })
}

export async function chooseAvatarImage(file: Blob): Promise<boolean> {
	accountProblem.set(undefined)
	const image = await readImage(file)
	if (image === undefined) {
		accountProblem.set('Não deu para ler essa imagem.')
		return false
	}
	const side = Math.min(image.width, image.height)
	const canvas = document.createElement('canvas')
	canvas.width = PICTURE_SIDE
	canvas.height = PICTURE_SIDE
	const context = canvas.getContext('2d')
	if (context === null) return false
	context.imageSmoothingQuality = 'high'
	context.fillStyle = '#ffffff'
	context.fillRect(0, 0, PICTURE_SIDE, PICTURE_SIDE)
	context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, PICTURE_SIDE, PICTURE_SIDE)
	image.close()
	account.set({ ...account(), picture: canvas.toDataURL('image/jpeg', PICTURE_QUALITY) })
	return true
}

export async function checkPassword(password: string): Promise<boolean> {
	const { credential } = account()
	return credential === undefined || matchesCredential(password, credential)
}

export async function definePassword(password: string, hint: string): Promise<boolean> {
	if (password === '') {
		account.set({ ...account(), credential: undefined, hint: '' })
		return true
	}
	if (!passwordsAreSupported()) return false
	const credential = await createCredential(password)
	account.set({ ...account(), credential, hint: hint.trim() })
	return true
}

export async function changePassword(current: string, next: string, hint: string): Promise<boolean> {
	accountProblem.set(undefined)
	if (!(await checkPassword(current))) {
		accountProblem.set('A senha atual não confere.')
		return false
	}
	if (await definePassword(next, hint)) return true
	accountProblem.set('Este navegador só guarda senha em páginas seguras (https).')
	return false
}

const escapeText = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')

export function initialsOf(name: string): string {
	const words = name.trim().split(/\s+/).filter((word) => word !== '')
	const chosen = words.length > 1 ? [words[0], words[words.length - 1]] : words
	return chosen.map((word) => [...word][0].toLocaleUpperCase('pt-BR')).join('')
}

export function avatarMarkup({ name, picture }: Pick<TAccount, 'name' | 'picture'>): string {
	if (picture?.startsWith(IMAGE_PREFIX)) return `<img src="${escapeText(picture)}" alt="" />`
	if (picture?.startsWith(ICON_PREFIX)) return iconMarkup(picture.slice(ICON_PREFIX.length), AVATAR_ICON_SIZE)
	return `<b>${escapeText(initialsOf(name))}</b>`
}
