import '../core/pending-reset'
import { signal } from '@lotexiu/typescript'
import { STORAGE_KEYS } from '../core/declarations'
import { EFFECT_BY_ID, EFFECTS } from './definitions'
import { LENS_INFO } from './info'
import type { TEffectInfo } from './info'

export const NO_EFFECT = 'none'
export { EFFECT_BY_ID, EFFECTS }

export const EFFECT_CHOICES: readonly TEffectInfo[] = [...EFFECTS, LENS_INFO]
export const EFFECT_CHOICE_BY_ID = new Map(EFFECT_CHOICES.map((choice) => [choice.id, choice]))

function readStoredEffect(): string {
	try {
		const stored = localStorage.getItem(STORAGE_KEYS.EFFECT)
		return stored !== null && (stored === NO_EFFECT || EFFECT_CHOICE_BY_ID.has(stored)) ? stored : NO_EFFECT
	} catch {
		return NO_EFFECT
	}
}

export const mouseEffect = signal<string>(readStoredEffect())

export function chooseEffect(id: string): void {
	mouseEffect.set(id)
	try {
		localStorage.setItem(STORAGE_KEYS.EFFECT, id)
	} catch {
		return
	}
}

export function cycleEffect(): void {
	const ids = [NO_EFFECT, ...EFFECT_CHOICES.map((choice) => choice.id)]
	chooseEffect(ids[(ids.indexOf(mouseEffect()) + 1) % ids.length])
}
