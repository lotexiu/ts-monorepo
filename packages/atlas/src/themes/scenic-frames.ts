import { Random, ValueNoise } from '@lotexiu/typescript'

const DECO_INSET = 3
const DECO_STEP = 9
const DECO_LINE_GAP = 5
const INK_INSET = 6
const INK_SPACING = 14
const GLASS_BORDER = 13
const GLASS_INSET = 2
const GLASS_COLORS = ['#b81f38', '#1b4db4', '#d99a1c', '#128258', '#6f2aa0', '#1488ae', '#cf5f1e']
const LEAD = '#17171d'
const LEAD_SHINE = '#5d5e6b'
const SHINE_DEPTH = 3.6
const GOLD_INDEX = 2

const rounded = (value: number) => Math.round(value * 10) / 10

function steppedPath(width: number, height: number, inset: number, step: number): string {
	const right = width - inset
	const bottom = height - inset
	const near = inset + step
	const far = inset + step * 2
	return `M${far} ${inset}H${right - step * 2}V${near}H${right - step}V${far}H${right}V${bottom - step * 2}H${right - step}V${bottom - step}H${right - step * 2}V${bottom}H${far}V${bottom - step}H${near}V${bottom - step * 2}H${inset}V${far}H${near}V${near}H${far}Z`
}

export function decoFrameMarkup(width: number, height: number, seed: string): string {
	const gradient = `deco-${seed.replace(/[^\w-]/g, '-')}`
	const fan = [6, 11, 16].map((radius) => `<path d="M${width / 2 - radius} ${DECO_INSET + 1}A${radius} ${radius * 0.62} 0 0 0 ${width / 2 + radius} ${DECO_INSET + 1}" />`).join('')
	return `<svg class="window-frame-art" width="${width}" height="${height}" aria-hidden="true"><defs><linearGradient id="${gradient}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--gold-start)" /><stop offset="0.3" stop-color="var(--gold-middle)" /><stop offset="0.55" stop-color="var(--gold-end)" /><stop offset="0.8" stop-color="var(--gold-middle)" /><stop offset="1" stop-color="var(--gold-start)" /></linearGradient></defs><path d="${steppedPath(width, height, DECO_INSET, DECO_STEP)}" fill="var(--surface)" stroke="url(#${gradient})" stroke-width="2.4" /><g fill="none" stroke="url(#${gradient})" stroke-width="1"><path d="${steppedPath(width, height, DECO_INSET + DECO_LINE_GAP, DECO_STEP - 1)}" />${fan}</g></svg>`
}

type TBrushPoint = { readonly x: number; readonly y: number }

function brushStroke(start: TBrushPoint, end: TBrushPoint, thickness: number, noise: ValueNoise, lane: number): string {
	const length = Math.hypot(end.x - start.x, end.y - start.y)
	const steps = Math.max(3, Math.round(length / INK_SPACING))
	const alongX = (end.x - start.x) / length
	const alongY = (end.y - start.y) / length
	const upper: string[] = []
	const lower: string[] = []
	for (let step = 0; step <= steps; step++) {
		const progress = step / steps
		const pressure = 0.45 + noise.at(progress * 5 + lane, lane) * 0.9
		const taper = Math.min(1, progress * 9 + 0.35) * Math.min(1, (1 - progress) * 7 + 0.12)
		const half = (thickness * pressure * taper) / 2
		const wobble = (noise.at(progress * 8 + lane * 3, lane + 20) - 0.5) * 2.4
		const x = start.x + alongX * length * progress - alongY * wobble
		const y = start.y + alongY * length * progress + alongX * wobble
		upper.push(`${rounded(x - alongY * half)} ${rounded(y + alongX * half)}`)
		lower.unshift(`${rounded(x + alongY * half)} ${rounded(y - alongX * half)}`)
	}
	return `M${upper.join('L')}L${lower.join('L')}Z`
}

export function inkFrameMarkup(width: number, height: number, seed: string): string {
	const noise = new ValueNoise(new Random(seed).int(1, 9999))
	const left = INK_INSET
	const top = INK_INSET
	const right = width - INK_INSET
	const bottom = height - INK_INSET
	const strokes = [
		brushStroke({ x: left - 4, y: top }, { x: right + 2, y: top + 1 }, 6, noise, 1),
		brushStroke({ x: right, y: top - 3 }, { x: right - 1, y: bottom + 3 }, 4.4, noise, 2),
		brushStroke({ x: right + 3, y: bottom }, { x: left - 2, y: bottom - 1 }, 5.4, noise, 3),
		brushStroke({ x: left, y: bottom + 2 }, { x: left + 1, y: top - 4 }, 4, noise, 4),
	]
	return `<svg class="window-frame-art" width="${width}" height="${height}" aria-hidden="true"><rect x="${left}" y="${top}" width="${Math.max(0, right - left)}" height="${Math.max(0, bottom - top)}" fill="var(--surface)" /><path d="${strokes.join('')}" fill="var(--outline)" /></svg>`
}

function glassCuts(length: number, random: Random): number[] {
	const cuts = [0]
	while (length - cuts[cuts.length - 1] > 110) cuts.push(cuts[cuts.length - 1] + 38 + random.uniform() * 46)
	return [...cuts, length]
}

export function stainedFrameMarkup(width: number, height: number, seed: string): string {
	const random = new Random(seed)
	const inner = GLASS_INSET + GLASS_BORDER
	const pieces: string[] = []
	const shines: string[] = []
	const identifier = `glass-${seed.replace(/[^\w-]/g, '-')}`
	const gradientOf = (index: number) => `${identifier}-${index}`
	let previous = -1
	const nextColor = () => {
		let index = random.int(0, GLASS_COLORS.length - 1)
		if (index === previous) index = (index + 1) % GLASS_COLORS.length
		previous = index
		return `url(#${gradientOf(index)})`
	}
	const piece = (points: string) => pieces.push(`<path class="glass-piece" d="M${points}Z" fill="${nextColor()}" />`)
	const sides = [
		{ length: width - inner * 2, place: (along: number, depth: number) => `${rounded(inner + along)} ${GLASS_INSET + depth}` },
		{ length: height - inner * 2, place: (along: number, depth: number) => `${width - GLASS_INSET - depth} ${rounded(inner + along)}` },
		{ length: width - inner * 2, place: (along: number, depth: number) => `${rounded(width - inner - along)} ${height - GLASS_INSET - depth}` },
		{ length: height - inner * 2, place: (along: number, depth: number) => `${GLASS_INSET + depth} ${rounded(height - inner - along)}` },
	]
	sides.forEach((side) => {
		const cuts = glassCuts(Math.max(0, side.length), random)
		const slants = cuts.map((_cut, index) => (index === 0 || index === cuts.length - 1 ? 0 : (random.uniform() - 0.5) * 14))
		cuts.slice(1).forEach((cut, index) => piece(`${side.place(cuts[index] - slants[index], 0)}L${side.place(cut - slants[index + 1], 0)}L${side.place(cut + slants[index + 1], GLASS_BORDER)}L${side.place(cuts[index] + slants[index], GLASS_BORDER)}`))
		cuts.slice(1).forEach((cut, index) => shines.push(`M${side.place(cuts[index] + 6, SHINE_DEPTH)}L${side.place(cuts[index] + (cut - cuts[index]) * (0.35 + random.uniform() * 0.4), SHINE_DEPTH)}`))
	})
	const corners = [[GLASS_INSET, GLASS_INSET], [width - inner, GLASS_INSET], [width - inner, height - inner], [GLASS_INSET, height - inner]]
		.map(([left, top]) => `<rect class="glass-piece" x="${left}" y="${top}" width="${GLASS_BORDER}" height="${GLASS_BORDER}" fill="url(#${gradientOf(GOLD_INDEX)})" />`)
		.join('')
	const gradients = GLASS_COLORS.map((color, index) => `<linearGradient id="${gradientOf(index)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="color-mix(in srgb, ${color}, white 42%)" /><stop offset="0.4" stop-color="${color}" /><stop offset="0.62" stop-color="color-mix(in srgb, ${color}, white 16%)" /><stop offset="1" stop-color="color-mix(in srgb, ${color}, black 38%)" /></linearGradient>`).join('')
	return `<svg class="window-frame-art" width="${width}" height="${height}" aria-hidden="true"><defs>${gradients}</defs><rect x="${GLASS_INSET}" y="${GLASS_INSET}" width="${Math.max(0, width - GLASS_INSET * 2)}" height="${Math.max(0, height - GLASS_INSET * 2)}" rx="3" fill="${LEAD}" /><rect x="${inner}" y="${inner}" width="${Math.max(0, width - inner * 2)}" height="${Math.max(0, height - inner * 2)}" fill="var(--surface)" /><g stroke="${LEAD}" stroke-width="3" stroke-linejoin="round">${pieces.join('')}${corners}</g><path d="${shines.join('')}" fill="none" stroke="rgba(255, 255, 255, 0.55)" stroke-width="1.6" stroke-linecap="round" /><rect x="${GLASS_INSET - 0.5}" y="${GLASS_INSET - 0.5}" width="${Math.max(0, width - GLASS_INSET * 2 + 1)}" height="${Math.max(0, height - GLASS_INSET * 2 + 1)}" rx="3" fill="none" stroke="${LEAD_SHINE}" stroke-width="0.8" /><rect x="${inner}" y="${inner}" width="${Math.max(0, width - inner * 2)}" height="${Math.max(0, height - inner * 2)}" fill="none" stroke="${LEAD}" stroke-width="4" /></svg>`
}
