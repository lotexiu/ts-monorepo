import type { TContextAction } from '../../core/context-menu'
import { applyAsAvatar, applyAsWallpaper } from './state'

export const useImageAs = (id: string): TContextAction => ({
	label: 'Usar como',
	items: [
		{ label: 'Papel de parede', run: () => void applyAsWallpaper(id) },
		{ label: 'Foto de perfil', run: () => void applyAsAvatar(id) },
	],
})
