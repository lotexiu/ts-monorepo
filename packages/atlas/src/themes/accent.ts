import { debouncedValue } from '@lotexiu/typescript'
import { describeHex, strengthOf } from '../render/color-shift'

const SETTLE_MILLISECONDS = 120

export type TAccentLook = { readonly hue: number; readonly strength: number }

export const chosenAccent = debouncedValue<string | undefined>(undefined, SETTLE_MILLISECONDS)

export function accentLookOf(accent: string | undefined, seed: string): TAccentLook | undefined {
	if (accent === undefined || accent.toLowerCase() === seed.toLowerCase()) return undefined
	const description = describeHex(accent)
	return { hue: description.hue, strength: strengthOf(description) }
}

export function accentVariables(seed: string, anchor = seed): Readonly<Record<'accent-turn' | 'accent-strength', string>> {
	const look = accentLookOf(chosenAccent(), seed)
	if (look === undefined) return ORIGINAL_ACCENT
	return { 'accent-turn': (look.hue - describeHex(anchor).hue).toFixed(2), 'accent-strength': look.strength.toFixed(3) }
}

export const ORIGINAL_ACCENT = { 'accent-turn': '0', 'accent-strength': '1' } as const

export const followAccent = (color: string, alpha = 1): string => `oklch(from ${color} l calc(c * var(--accent-strength, 1)) calc(h + var(--accent-turn, 0)) / ${alpha})`
