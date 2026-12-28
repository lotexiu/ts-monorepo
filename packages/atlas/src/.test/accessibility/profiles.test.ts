import { afterEach, describe, expect, it } from 'vitest'
import { highContrast, reduceMotion, solidSurfaces, textScale, textSpacing } from '../../accessibility/preferences'
import { ACCESSIBILITY_PROFILES, hasChanges, isProfileActive, restoreStandards, toggleProfile } from '../../accessibility/profiles'

const profile = (id: string) => ACCESSIBILITY_PROFILES.find((candidate) => candidate.id === id)!

afterEach(restoreStandards)

describe('perfis de acessibilidade', () => {
	it('cada perfil liga e desliga por completo', () => {
		for (const candidate of ACCESSIBILITY_PROFILES) {
			toggleProfile(candidate)
			expect(isProfileActive(candidate), candidate.id).toBe(true)
			toggleProfile(candidate)
			expect(isProfileActive(candidate), candidate.id).toBe(false)
			expect(hasChanges(), candidate.id).toBe(false)
		}
	})

	it('desligar um perfil mantém o que outro ainda usa', () => {
		toggleProfile(profile('low-vision'))
		toggleProfile(profile('reading'))
		toggleProfile(profile('low-vision'))
		expect(highContrast()).toBe(false)
		expect(textScale()).toBe(1)
		expect(solidSurfaces()).toBe(true)
		expect(textSpacing()).toBe(true)
	})

	it('deixa de estar ativo quando um dos ajustes muda à mão', () => {
		toggleProfile(profile('motion'))
		reduceMotion.set(false)
		expect(isProfileActive(profile('motion'))).toBe(false)
	})
})
