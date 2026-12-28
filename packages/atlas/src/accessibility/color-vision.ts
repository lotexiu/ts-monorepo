import { computed } from '@lotexiu/typescript'
import { colorFilter, colorFilterMode, colorFilterStrength } from './preferences'
import type { TColorFilter, TColorFilterMode } from './preferences'

export type TColorMatrix = readonly (readonly number[])[]

type TDeficiency = 'protanopia' | 'deuteranopia' | 'tritanopia'

const IDENTITY: TColorMatrix = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
const LUMINANCE = [0.2126, 0.7152, 0.0722]
const NAMESPACE = 'http://www.w3.org/2000/svg'
const FILTER_ID = 'atlas-color-vision'

const PERCEIVED: Readonly<Record<TDeficiency, TColorMatrix>> = {
	protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
	deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
	tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
}

const LOSS_MOVED_TO: Readonly<Record<TDeficiency, TColorMatrix>> = {
	protanopia: [[0, 0, 0], [0.7, 1, 0], [0.7, 0, 1]],
	deuteranopia: [[1, 0.7, 0], [0, 0, 0], [0, 0.7, 1]],
	tritanopia: [[1, 0, 0.7], [0, 1, 0.7], [0, 0, 0]],
}

const isDeficiency = (filter: TColorFilter): filter is TDeficiency => filter in PERCEIVED

const combine = (left: TColorMatrix, right: TColorMatrix, join: (first: number, second: number) => number): TColorMatrix => left.map((row, rowIndex) => row.map((value, columnIndex) => join(value, right[rowIndex][columnIndex])))

const multiply = (left: TColorMatrix, right: TColorMatrix): TColorMatrix => left.map((row) => IDENTITY.map((_, columnIndex) => row.reduce((total, value, index) => total + value * right[index][columnIndex], 0)))

function fullMatrix(filter: TColorFilter, mode: TColorFilterMode): TColorMatrix {
	if (filter === 'grayscale') return [LUMINANCE, LUMINANCE, LUMINANCE]
	if (!isDeficiency(filter)) return IDENTITY
	if (mode === 'simulate') return PERCEIVED[filter]
	const lost = combine(IDENTITY, PERCEIVED[filter], (original, perceived) => original - perceived)
	return combine(IDENTITY, multiply(LOSS_MOVED_TO[filter], lost), (original, moved) => original + moved)
}

export function colorMatrix(filter: TColorFilter, mode: TColorFilterMode, strength: number): TColorMatrix {
	return combine(IDENTITY, fullMatrix(filter, mode), (original, changed) => original + (changed - original) * strength)
}

function filterValues(filter: TColorFilter, mode: TColorFilterMode, strength: number): string {
	const [matrix, offset] = filter === 'inverted' ? [combine(IDENTITY, IDENTITY, (value) => value * (1 - 2 * strength)), strength] : [colorMatrix(filter, mode, strength), 0]
	return `${matrix.map((row) => `${row.map((value) => value.toFixed(4)).join(' ')} 0 ${offset}`).join(' ')} 0 0 0 1 0`
}

const applied = computed(() => {
	const filter = (colorFilter() ?? 'none') as TColorFilter
	return filter === 'none' ? undefined : { values: filterValues(filter, colorFilterMode() as TColorFilterMode, colorFilterStrength()), space: filter === 'inverted' ? 'sRGB' : 'linearRGB' }
})

export function installColorFilter(): () => void {
	const root = document.documentElement
	let drawing: SVGSVGElement | undefined
	const remove = () => {
		root.style.removeProperty('filter')
		drawing?.remove()
		drawing = undefined
	}
	const apply = () => {
		const wanted = applied()
		if (wanted === undefined) return remove()
		if (drawing === undefined) {
			drawing = document.createElementNS(NAMESPACE, 'svg')
			drawing.setAttribute('class', 'color-vision')
			drawing.setAttribute('aria-hidden', 'true')
			const filter = document.createElementNS(NAMESPACE, 'filter')
			filter.id = FILTER_ID
			filter.append(document.createElementNS(NAMESPACE, 'feColorMatrix'))
			drawing.append(filter)
			document.body.append(drawing)
		}
		const matrix = drawing.querySelector('feColorMatrix')
		matrix?.setAttribute('values', wanted.values)
		matrix?.setAttribute('color-interpolation-filters', wanted.space)
		root.style.filter = `url(#${FILTER_ID})`
	}
	apply()
	const stop = applied.subscribe(apply)
	return () => {
		stop()
		remove()
	}
}
