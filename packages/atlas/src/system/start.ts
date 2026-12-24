import { installLauncherKeys } from '../shell/launcher'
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
	const stops = [followPhase(), followIdleness(), tintScreen(), installLauncherKeys(), () => window.removeEventListener('keydown', handleKey)]
	return () => stops.forEach((stop) => stop())
}
