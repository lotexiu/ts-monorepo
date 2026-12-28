import { desk, windowDesk } from '../core/desk'
import type { TDeskWindow } from '../core/desk'

const CLEAR_MILLISECONDS = 1200

let board: HTMLElement | undefined
let clearing: ReturnType<typeof setTimeout> | undefined

export function announce(text: string): void {
	if (board === undefined) return
	board.textContent = text
	clearTimeout(clearing)
	clearing = setTimeout(() => board?.replaceChildren(), CLEAR_MILLISECONDS)
}

const ZONE_NAMES: Readonly<Record<string, string>> = { left: 'na metade esquerda', right: 'na metade direita', 'top-left': 'no canto superior esquerdo', 'top-right': 'no canto superior direito', 'bottom-left': 'no canto inferior esquerdo', 'bottom-right': 'no canto inferior direito' }

function placeOf({ frame }: TDeskWindow): string {
	if (frame.state() !== 'normal') return frame.state()
	return frame.zone() ?? 'normal'
}

function placeName(place: string): string {
	if (place === 'maximized') return 'maximizada'
	if (place === 'minimized') return 'minimizada'
	return ZONE_NAMES[place] ?? 'no tamanho normal'
}

function followPlaces(): () => void {
	const stops = new Map<string, () => void>()
	const follow = () => {
		const windows = desk.windows()
		const kept = new Set(windows.map(({ id }) => id))
		for (const [id, stop] of stops) {
			if (kept.has(id)) continue
			stop()
			stops.delete(id)
		}
		for (const managed of windows) {
			if (stops.has(managed.id)) continue
			let place = placeOf(managed)
			const tell = () => {
				const next = placeOf(managed)
				if (next === place) return
				place = next
				announce(`${managed.data.app.title} ${placeName(next)}`)
			}
			const own = [managed.frame.state.subscribe(tell), managed.frame.zone.subscribe(tell)]
			stops.set(managed.id, () => own.forEach((stop) => stop()))
		}
	}
	follow()
	const stopFollowing = desk.windows.subscribe(follow)
	return () => {
		stopFollowing()
		stops.forEach((stop) => stop())
	}
}

export function installAnnouncer(): () => void {
	board = document.createElement('div')
	board.className = 'visually-hidden'
	board.setAttribute('role', 'status')
	document.body.append(board)
	const stops = [followPlaces(), windowDesk.workspace.subscribe(() => announce(`Área de trabalho ${windowDesk.workspace()}`))]
	return () => {
		stops.forEach((stop) => stop())
		clearTimeout(clearing)
		board?.remove()
		board = undefined
	}
}
