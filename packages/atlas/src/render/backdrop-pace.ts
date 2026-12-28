import { computed, LoadGovernor, signal } from '@lotexiu/typescript'
import type { TCanvasPace } from '@lotexiu/dom'
import { windowDesk } from '../core/desk'
import { isBetween, isBoolean, isOneOf, persistedSignal } from '../core/persisted'
import { SOUNDSCAPES } from '../audio/soundscapes'
import { threads } from '../core/threads'
import { systemPhase } from '../system/phase'
import type { TSystemPhase } from '../system/phase'

export type TBackdropBehavior = 'keep' | 'slow' | 'pause'

export const BACKDROP_FRAMES = { MINIMUM: 20, MAXIMUM: 150, STEP: 5, DEFAULT: 60, CALM: 30 } as const
export const BACKDROP_RESOLUTION = { MINIMUM: 0.25, MAXIMUM: 1, STEP: 0.25 } as const
export const BACKDROP_BEHAVIORS: readonly TBackdropBehavior[] = ['keep', 'slow', 'pause']
export const BACKDROP_BEHAVIOR_LABELS: Readonly<Record<string, string>> = { keep: 'Continuar', slow: `Até ${BACKDROP_FRAMES.CALM} quadros`, pause: 'Pausar' }

const HIDDEN_PHASES: readonly TSystemPhase[] = ['off', 'suspended', 'starting']

export const backdropFrames = persistedSignal<number>('atlas.backdrop.frames', BACKDROP_FRAMES.DEFAULT, isBetween(BACKDROP_FRAMES.MINIMUM, BACKDROP_FRAMES.MAXIMUM))
export const backdropResolution = persistedSignal<number>('atlas.backdrop.resolution', 1, isBetween(BACKDROP_RESOLUTION.MINIMUM, BACKDROP_RESOLUTION.MAXIMUM))
export const backdropAdapts = persistedSignal('atlas.backdrop.adapts', true, isBoolean)
export const backdropWhenCovered = persistedSignal<string | undefined>('atlas.backdrop.covered', 'keep', isOneOf(BACKDROP_BEHAVIORS))
export const backdropWhenAway = persistedSignal<string | undefined>('atlas.backdrop.away', 'keep', isOneOf(BACKDROP_BEHAVIORS))

const pageIsActive = signal(true)
const governor = new LoadGovernor({ maximum: 1 })

const isCovered = computed(() => windowDesk.visibleHere().some((managed) => managed.frame.state() === 'maximized'))

export const framesLabel = (frames: number): string => (frames >= BACKDROP_FRAMES.MAXIMUM ? 'livre' : `${frames}/s`)

const chosenFrames = (): number => (backdropFrames() >= BACKDROP_FRAMES.MAXIMUM ? Infinity : backdropFrames())

const isRelieving = computed(() => backdropAdapts() && governor.level() === 0 && chosenFrames() > BACKDROP_FRAMES.CALM)

const framesAllowed = computed(() => {
	if (HIDDEN_PHASES.includes(systemPhase())) return 0
	const behaviors = [isCovered() ? backdropWhenCovered() : 'keep', pageIsActive() ? 'keep' : backdropWhenAway()]
	if (behaviors.includes('pause')) return 0
	return behaviors.includes('slow') || isRelieving() ? Math.min(BACKDROP_FRAMES.CALM, chosenFrames()) : chosenFrames()
})

export const backdropPace = computed<TCanvasPace>(() => ({ framesPerSecond: framesAllowed(), resolution: backdropResolution() }))

export const backdropSummary = computed(() => {
	const background = threads().background
	if (background === undefined) return 'Este tema não tem fundo animado em canvas: não há o que limitar.'
	if (framesAllowed() === 0) return 'Agora: pausado.'
	const reading = background.framesPerSecond === 0 ? 'Agora: medindo' : `Agora: ${Math.round(background.framesPerSecond)} quadros/s, ${background.averageMilliseconds.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ms cada`
	const silence = background.program in SOUNDSCAPES ? '' : ' Este fundo não tem som.'
	return `${reading}.${isRelieving() ? ' Reduzido até a mesa voltar a ficar fluida.' : ''}${silence}`
})

export function relieveBackdrop(framesPerSecond: number): void {
	if (backdropAdapts() && document.visibilityState === 'visible') governor.sample(framesPerSecond)
	else governor.reset()
}

export function followPageActivity(): () => void {
	const note = () => pageIsActive.set(document.hasFocus() || document.activeElement instanceof HTMLIFrameElement)
	note()
	window.addEventListener('focus', note)
	window.addEventListener('blur', note)
	return () => {
		window.removeEventListener('focus', note)
		window.removeEventListener('blur', note)
	}
}
