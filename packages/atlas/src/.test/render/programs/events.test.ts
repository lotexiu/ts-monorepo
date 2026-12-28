import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import type { Instrument } from '../../../audio/instrument'
import { SOUNDSCAPES } from '../../../audio/soundscapes'
import { BACKGROUND_PROGRAMS } from '../../../render/programs/registry'

const SILENT = ['aurora', 'blueprint', 'glass', 'terminal']
const NOISY = ['ocean', 'rain']
const sourceOf = (identifier: string) => readFileSync(new URL(`../../../render/programs/${identifier}.ts`, import.meta.url), 'utf8')

describe('sons dos fundos', () => {
	it('só ficam mudos os fundos escolhidos para isso', () => {
		expect(Object.keys(BACKGROUND_PROGRAMS).filter((identifier) => !(`background:${identifier}` in SOUNDSCAPES)).sort()).toEqual(SILENT)
	})

	it('ruído contínuo só onde há água', () => {
		vi.useFakeTimers()
		vi.stubGlobal('window', globalThis)
		const noisy = Object.entries(SOUNDSCAPES).filter(([, soundscape]) => {
			const breeze = vi.fn(() => () => undefined)
			soundscape.ambience?.({ breeze, drone: () => () => undefined } as unknown as Instrument, 'dark')
			return breeze.mock.calls.length > 0
		})
		vi.unstubAllGlobals()
		vi.useRealTimers()
		expect(noisy.map(([program]) => program.replace('background:', '')).sort()).toEqual(NOISY)
	})

	it.each(Object.keys(BACKGROUND_PROGRAMS))('%s responde a tudo o que avisa', (identifier) => {
		const soundscape = SOUNDSCAPES[`background:${identifier}`]
		const emitted = new Set([...sourceOf(identifier).matchAll(/emit\?\.\('([\w-]+)'/g)].map(([, name]) => name))
		expect([...emitted].sort()).toEqual(Object.keys(soundscape?.events ?? {}).sort())
	})
})
