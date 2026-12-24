import type { TPoint } from '@lotexiu/typescript'

export type TConstellation = { readonly name: string; readonly stars: readonly (TPoint & { readonly brightness: number })[]; readonly links: readonly (readonly [number, number])[] }

const star = (x: number, y: number, brightness = 0.6) => ({ x, y, brightness })

export const CONSTELLATIONS: readonly TConstellation[] = [
	{
		name: 'Órion',
		stars: [star(0.47, 0), star(0.22, 0.14, 1), star(0.7, 0.18, 0.8), star(0.38, 0.52, 0.8), star(0.465, 0.49, 0.8), star(0.55, 0.455, 0.8), star(0.3, 0.95, 0.7), star(0.8, 0.9, 1)],
		links: [[0, 1], [0, 2], [1, 3], [2, 5], [3, 4], [4, 5], [3, 6], [5, 7], [6, 7]],
	},
	{
		name: 'Cruzeiro do Sul',
		stars: [star(0.44, 0, 0.8), star(0.56, 1, 1), star(0.16, 0.56, 0.9), star(0.86, 0.36, 0.65), star(0.74, 0.62, 0.4)],
		links: [[0, 1], [2, 3]],
	},
	{
		name: 'Escorpião',
		stars: [star(0.88, 0.02, 0.6), star(0.93, 0.16, 0.7), star(0.92, 0.31, 0.6), star(0.76, 0.22, 0.5), star(0.69, 0.28, 1), star(0.63, 0.36, 0.5), star(0.5, 0.56, 0.7), star(0.47, 0.71, 0.5), star(0.45, 0.86, 0.5), star(0.32, 0.95, 0.5), star(0.14, 0.9, 0.7), star(0.06, 0.77, 0.5), star(0.09, 0.69, 0.5), star(0.17, 0.62, 0.9)],
		links: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13]],
	},
	{
		name: 'Ursa Maior',
		stars: [star(0, 0.36, 0.8), star(0.2, 0.24, 0.7), star(0.34, 0.3, 0.9), star(0.5, 0.38, 0.5), star(0.55, 0.62, 0.7), star(0.88, 0.66, 0.7), star(0.92, 0.34, 1)],
		links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
	},
	{
		name: 'Leão',
		stars: [star(0.8, 0.76, 1), star(0.78, 0.54, 0.5), star(0.7, 0.38, 0.8), star(0.74, 0.2, 0.5), star(0.89, 0.08, 0.5), star(0.99, 0.17, 0.6), star(0.24, 0.36, 0.7), star(0.27, 0.62, 0.6), star(0, 0.66, 0.9)],
		links: [[5, 4], [4, 3], [3, 2], [2, 1], [1, 0], [2, 6], [6, 8], [8, 7], [7, 0], [6, 7]],
	},
	{
		name: 'Cassiopeia',
		stars: [star(0, 0.28, 0.6), star(0.27, 0.62, 0.7), star(0.5, 0.36, 1), star(0.77, 0.74, 0.8), star(1, 0.2, 0.8)],
		links: [[0, 1], [1, 2], [2, 3], [3, 4]],
	},
	{
		name: 'Cisne',
		stars: [star(0.18, 0.08, 1), star(0.36, 0.32, 0.8), star(0.6, 0.64, 0.5), star(0.86, 1, 0.8), star(0.68, 0.12, 0.7), star(0.96, 0, 0.5), star(0.16, 0.6, 0.7), star(0, 0.82, 0.5)],
		links: [[0, 1], [1, 2], [2, 3], [5, 4], [4, 1], [1, 6], [6, 7]],
	},
	{
		name: 'Pégaso',
		stars: [star(0.12, 0.2, 0.8), star(0.5, 0.16, 0.8), star(0.52, 0.56, 0.8), star(0.14, 0.6, 0.7), star(0.72, 0.68, 0.5), star(0.84, 0.88, 0.5), star(1, 0.72, 0.9), star(0.74, 0.02, 0.6)],
		links: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 6], [1, 7]],
	},
]
