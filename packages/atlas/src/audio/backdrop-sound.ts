import { computed, signal, Subscription } from '@lotexiu/typescript'
import type { TCanvasSettings } from '@lotexiu/dom'
import { isBetween, isBoolean, persistedSignal } from '../core/persisted'
import { threads } from '../core/threads'
import { backdropPace } from '../render/backdrop-pace'
import { systemPhase } from '../system/phase'
import { deskTheme } from '../themes/engine'
import { audioContext } from './context'
import { Instrument } from './instrument'
import { SOUNDSCAPES } from './soundscapes'

export const BACKDROP_VOLUME = { MINIMUM: 0, MAXIMUM: 1, STEP: 0.05, DEFAULT: 0.5 } as const

const NO_DETAIL: TCanvasSettings = {}
const GESTURES = ['pointerdown', 'pointerup', 'keydown'] as const

export const backdropSound = persistedSignal('atlas.backdrop.sound', true, isBoolean)
export const backdropVolume = persistedSignal<number>('atlas.backdrop.volume', BACKDROP_VOLUME.DEFAULT, isBetween(BACKDROP_VOLUME.MINIMUM, BACKDROP_VOLUME.MAXIMUM))

const pageIsVisible = signal(true)

export type TBackdropEvent = { readonly program: string; readonly name: string; readonly detail: TCanvasSettings }

export const backdropEventHappened = new Subscription<TBackdropEvent>()

export const performingProgram = computed<string | undefined>(() => {
	const program = threads().background?.program
	const isMoving = systemPhase() === 'desktop' && pageIsVisible() && deskTheme.activeAdjustments().animated !== false && backdropPace().framesPerSecond !== 0
	return isMoving && program !== undefined && program in SOUNDSCAPES ? program : undefined
})

export const audibleProgram = computed<string | undefined>(() => (backdropSound() && backdropVolume() > 0 ? performingProgram() : undefined))

const scenery = computed(() => {
	const program = audibleProgram()
	return program === undefined ? undefined : `${program}|${deskTheme.mode()}`
})

let playing: { readonly program: string; readonly instrument: Instrument; readonly stopAmbience?: () => void } | undefined

function silence(): void {
	playing?.stopAmbience?.()
	playing?.instrument.dispose()
	playing = undefined
}

function perform(): void {
	silence()
	const program = audibleProgram()
	const context = program === undefined ? undefined : audioContext()
	if (program === undefined || context === undefined) return
	const instrument = new Instrument(context, backdropVolume())
	playing = { program, instrument, stopAmbience: SOUNDSCAPES[program].ambience?.(instrument, deskTheme.mode()) }
}

export function playBackdropEvent(program: string, name: string, detail: TCanvasSettings = NO_DETAIL): void {
	if (performingProgram() === program) backdropEventHappened.notify({ program, name, detail })
	if (playing?.program === program && audibleProgram() === program) SOUNDSCAPES[program].events?.[name]?.(playing.instrument, detail)
}

export function installBackdropSound(): () => void {
	const noteVisibility = () => pageIsVisible.set(document.visibilityState === 'visible')
	const startOnGesture = () => {
		if (playing === undefined && audibleProgram() !== undefined) perform()
	}
	noteVisibility()
	document.addEventListener('visibilitychange', noteVisibility)
	GESTURES.forEach((gesture) => window.addEventListener(gesture, startOnGesture, { passive: true }))
	const stops = [scenery.subscribe(perform), backdropVolume.subscribe(() => playing?.instrument.setVolume(backdropVolume()))]
	perform()
	return () => {
		document.removeEventListener('visibilitychange', noteVisibility)
		GESTURES.forEach((gesture) => window.removeEventListener(gesture, startOnGesture))
		stops.forEach((stop) => stop())
		silence()
	}
}
