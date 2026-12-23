import { Random, ValueNoise } from '@lotexiu/typescript'
import { MONTH_LABELS, WEEKDAY_LABELS } from './palette'

export type TSeriesData = { readonly name: string; readonly values: readonly number[] }
export type TSlice = { readonly name: string; readonly value: number }
export type TPoint2D = { readonly x: number; readonly y: number; readonly size: number }

const SERIES_NAMES = ['Visitas', 'Pedidos', 'Devoluções']
const CATEGORY_NAMES = ['Frontend', 'Backend', 'Dados', 'Design', 'Infra', 'Qualidade']
const RADAR_AXES = ['Velocidade', 'Memória', 'Acessibilidade', 'Cobertura', 'Simplicidade', 'Tamanho']

export function monthlySeries(seed: number, seriesCount = 3): readonly TSeriesData[] {
	const noise = new ValueNoise(seed)
	return SERIES_NAMES.slice(0, seriesCount).map((name, seriesIndex) => ({
		name,
		values: MONTH_LABELS.map((_, month) => Math.round(120 + seriesIndex * 40 + noise.at(month * 0.45, seriesIndex * 7.3) * 260 / (seriesIndex + 1))),
	}))
}

export function categoryTotals(seed: number): readonly TSlice[] {
	const random = new Random(seed)
	return CATEGORY_NAMES.map((name) => ({ name, value: random.int(20, 100) }))
}

export function radarSeries(seed: number): readonly TSeriesData[] {
	const random = new Random(seed)
	return ['Atual', 'Meta'].map((name) => ({ name, values: RADAR_AXES.map(() => random.int(35, 100)) }))
}

export const RADAR_AXIS_NAMES = RADAR_AXES

export function scatterPoints(seed: number, count = 70): readonly TPoint2D[] {
	const random = new Random(seed)
	return Array.from({ length: count }, () => {
		const x = random.normal(50, 18)
		return { x, y: x * 0.8 + random.normal(10, 14), size: random.int(3, 9) }
	})
}

export function activityGrid(seed: number): readonly (readonly number[])[] {
	const noise = new ValueNoise(seed)
	return WEEKDAY_LABELS.map((_, day) => Array.from({ length: 24 }, (__, hour) => noise.fractal(hour * 0.22, day * 0.9, { octaves: 3 })))
}
