import { installAnnouncer } from './announcer'
import { applyAppearance } from './appearance'
import { installCaptions } from './captions'
import { installColorFilter } from './color-vision'
import { installFlash } from './flash'
import { installNarrator } from './narrator'
import { installPointerHelp } from './pointer-help'
import { installRegions } from './regions'

export function startAccessibility(): () => void {
	const stops = [applyAppearance(), installColorFilter(), installCaptions(), installFlash(), installPointerHelp(), installRegions(), installAnnouncer(), installNarrator()]
	return () => stops.forEach((stop) => stop())
}
