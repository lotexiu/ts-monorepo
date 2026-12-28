import { highContrast } from '../accessibility/preferences'
import { backdropSound } from '../audio/backdrop-sound'
import { doNotDisturb } from '../core/notifications'
import { soundsEnabled } from '../core/sounds'
import { keepAwake } from '../system/idle'
import { nightLight } from '../system/screen'
import { deskTheme, toggleMode } from '../themes/engine'

export type TQuickTile = { readonly id: string; readonly label: string; readonly icon: string; readonly pressed: () => boolean; readonly run: () => void }

const toggleTile = (id: string, label: string, icon: string, value: { (): boolean; set(next: boolean): void }): TQuickTile => ({ id, label, icon, pressed: () => value(), run: () => value.set(!value()) })

export const QUICK_TILES: readonly TQuickTile[] = [
	{ id: 'mode', label: 'Modo escuro', icon: 'Moon', pressed: () => deskTheme.mode() === 'dark', run: toggleMode },
	toggleTile('high-contrast', 'Alto contraste', 'Contrast', highContrast),
	toggleTile('night', 'Luz noturna', 'Sunrise', nightLight),
	toggleTile('silence', 'Não perturbe', 'BellOff', doNotDisturb),
	toggleTile('sounds', 'Sons', 'Volume2', soundsEnabled),
	toggleTile('backdrop-sound', 'Som do fundo', 'Music', backdropSound),
	toggleTile('awake', 'Manter acesa', 'Coffee', keepAwake),
]
