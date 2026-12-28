import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BACKDROP_CAPTIONS, showCaption, shownCaptions, sideOf } from '../../accessibility/caption-list'
import { SOUNDSCAPES } from '../../audio/soundscapes'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
	vi.runAllTimers()
	vi.useRealTimers()
})

describe('legendas dos sons', () => {
	it('todo som de fundo tem legenda, e nenhuma legenda sobra', () => {
		expect(Object.keys(BACKDROP_CAPTIONS).sort()).toEqual(Object.keys(SOUNDSCAPES).sort())
		for (const [program, { ambience, events }] of Object.entries(SOUNDSCAPES)) {
			expect(Object.keys(BACKDROP_CAPTIONS[program].events).sort(), program).toEqual(Object.keys(events ?? {}).sort())
			expect(BACKDROP_CAPTIONS[program].ambience !== undefined, program).toBe(ambience !== undefined)
		}
	})

	it('um som repetido renova a legenda em vez de empilhar', () => {
		showCaption('tique-taque')
		vi.advanceTimersByTime(2000)
		showCaption('tique-taque')
		vi.advanceTimersByTime(2000)
		expect(shownCaptions()).toHaveLength(1)
		vi.advanceTimersByTime(1000)
		expect(shownCaptions()).toHaveLength(0)
	})

	it('mostra no máximo três e tira a mais antiga', () => {
		;['um', 'dois', 'três', 'quatro'].forEach((text) => showCaption(text))
		expect(shownCaptions().map(({ text }) => text)).toEqual(['dois', 'três', 'quatro'])
	})

	it('aponta o lado de onde o som vem', () => {
		expect([sideOf({ pan: -0.8 }), sideOf({ pan: 0.1 }), sideOf({ pan: 0.5 }), sideOf({})]).toEqual(['left', 'center', 'right', 'center'])
	})
})
