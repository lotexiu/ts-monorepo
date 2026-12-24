import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SOUNDSCAPES } from '../../../audio/soundscapes'
import { BACKGROUND_PROGRAMS } from '../../../render/programs/registry'

const sourceOf = (identifier: string) => readFileSync(new URL(`../../../render/programs/${identifier}.ts`, import.meta.url), 'utf8')

describe('sons dos fundos', () => {
	it.each(Object.keys(BACKGROUND_PROGRAMS))('%s tem som e responde a tudo o que avisa', (identifier) => {
		const soundscape = SOUNDSCAPES[`background:${identifier}`]
		expect(soundscape).toBeDefined()
		const emitted = new Set([...sourceOf(identifier).matchAll(/emit\?\.\('([\w-]+)'/g)].map(([, name]) => name))
		expect([...emitted].sort()).toEqual(Object.keys(soundscape.events ?? {}).sort())
		expect(emitted.size > 0 || soundscape.ambience !== undefined).toBe(true)
	})
})
