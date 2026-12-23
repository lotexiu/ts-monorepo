const LEGACY_MAXIMUM_ROUNDNESS = 2

type TStoredAdjustments = Readonly<Record<string, number | string | boolean>>

function parse(stored: string | null): TStoredAdjustments | undefined {
	if (stored === null) return undefined
	try {
		const parsed: unknown = JSON.parse(stored)
		return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as TStoredAdjustments) : undefined
	} catch {
		return undefined
	}
}

export function readAdjustments(stored: string | null, legacy: string | null): TStoredAdjustments {
	const current = parse(stored)
	if (current !== undefined) return current
	const previous = parse(legacy) ?? {}
	return typeof previous.roundness === 'number' ? { ...previous, roundness: previous.roundness / LEGACY_MAXIMUM_ROUNDNESS } : previous
}
