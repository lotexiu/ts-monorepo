import { startAccessibility } from '../accessibility/start'
import { installBackdropSound } from '../audio/backdrop-sound'
import { followPageActivity } from '../render/backdrop-pace'
import { installKeyShortcuts } from '../shell/key-shortcuts'
import { followIdleness } from './idle'
import { handleLoginKey } from './login'
import { systemPhase } from './phase'
import type { TSystemPhase } from './phase'
import { wake } from './power'
import { tintScreen } from './screen'

const ARRIVAL_MILLISECONDS = 900
const BROWSER_KEYS = /^F\d+$/
const DARK_PHASES: readonly TSystemPhase[] = ['off', 'suspended']

function followPhase(): () => void {
	const root = document.documentElement
	let timer: ReturnType<typeof setTimeout> | undefined
	const apply = () => {
		const arriving = systemPhase() === 'desktop' && root.dataset.phase !== undefined
		root.dataset.phase = systemPhase()
		clearTimeout(timer)
		root.toggleAttribute('data-arriving', arriving)
		if (arriving) timer = setTimeout(() => root.removeAttribute('data-arriving'), ARRIVAL_MILLISECONDS)
	}
	apply()
	return systemPhase.subscribe(apply)
}

function refuseStrayFiles(): () => void {
	const refuse = (event: DragEvent) => {
		if (event.defaultPrevented || event.dataTransfer?.types.includes('Files') !== true) return
		event.preventDefault()
		event.dataTransfer.dropEffect = 'none'
	}
	window.addEventListener('dragover', refuse)
	window.addEventListener('drop', refuse)
	return () => {
		window.removeEventListener('dragover', refuse)
		window.removeEventListener('drop', refuse)
	}
}

export function startSystem(): () => void {
	const handleKey = (event: KeyboardEvent) => {
		if (DARK_PHASES.includes(systemPhase())) {
			if (event.ctrlKey || event.metaKey || BROWSER_KEYS.test(event.key)) return
			event.preventDefault()
			wake()
			return
		}
		handleLoginKey(event)
	}
	window.addEventListener('keydown', handleKey)
	const stops = [followPhase(), followIdleness(), tintScreen(), installKeyShortcuts(), followPageActivity(), installBackdropSound(), startAccessibility(), refuseStrayFiles(), () => window.removeEventListener('keydown', handleKey)]
	return () => stops.forEach((stop) => stop())
}
