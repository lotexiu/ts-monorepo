import { computed } from '@lotexiu/typescript'
import { backdropEventHappened, performingProgram } from '../audio/backdrop-sound'
import { tunePlayed } from '../core/sounds'
import { BACKDROP_CAPTIONS, clearCaptions, showCaption, shownCaptions, sideOf } from './caption-list'
import type { TCaption } from './caption-list'
import { createOverlay, whileOn } from './overlay'
import { soundCaptions } from './preferences'

const AMBIENCE_MILLISECONDS = 6000
const ARROWS: Readonly<Record<TCaption['side'], readonly [before: string, after: string]>> = { left: ['◀ ', ''], center: ['', ''], right: ['', ' ▶'] }

const ambience = computed(() => BACKDROP_CAPTIONS[performingProgram() ?? '']?.ambience)

function drawCaptions(): () => void {
	const layer = createOverlay('sound-captions')
	const draw = () =>
		layer.replaceChildren(
			...shownCaptions().map(({ text, side }) => {
				const line = document.createElement('span')
				const [before, after] = ARROWS[side]
				line.dataset.side = side
				line.textContent = `${before}[${text}]${after}`
				return line
			}),
		)
	const announceAmbience = () => {
		const text = ambience()
		if (text !== undefined) showCaption(text, 'center', AMBIENCE_MILLISECONDS)
	}
	const stops = [
		shownCaptions.subscribe(draw),
		ambience.subscribe(announceAmbience),
		tunePlayed.subscribe((text) => showCaption(text)),
		backdropEventHappened.subscribe(({ program, name, detail }) => {
			const text = BACKDROP_CAPTIONS[program]?.events[name]
			if (text !== undefined) showCaption(text, sideOf(detail))
		}),
	]
	announceAmbience()
	return () => {
		stops.forEach((stop) => stop())
		clearCaptions()
		layer.remove()
	}
}

export const installCaptions = (): (() => void) => whileOn(soundCaptions, drawCaptions)
