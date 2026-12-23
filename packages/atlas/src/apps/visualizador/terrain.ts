import { ValueNoise } from '@lotexiu/typescript'

export const MAP_WIDTH = 1600
export const MAP_HEIGHT = 1000
const NOISE_SCALE = 0.006
const PIXEL_BYTES = 4
const FRACTAL_OPTIONS = { octaves: 5 }

const LEVELS: readonly { readonly below: number; readonly color: readonly [number, number, number] }[] = [
	{ below: 0.36, color: [28, 70, 140] },
	{ below: 0.44, color: [46, 120, 190] },
	{ below: 0.48, color: [226, 208, 150] },
	{ below: 0.62, color: [74, 156, 84] },
	{ below: 0.74, color: [48, 112, 64] },
	{ below: 0.86, color: [126, 120, 112] },
	{ below: 2, color: [240, 244, 250] },
]

export function computeTerrainPixels(seed: number): Uint8ClampedArray<ArrayBuffer> {
	const noise = new ValueNoise(seed)
	const pixels = new Uint8ClampedArray(MAP_WIDTH * MAP_HEIGHT * PIXEL_BYTES)
	for (let row = 0; row < MAP_HEIGHT; row++) {
		for (let column = 0; column < MAP_WIDTH; column++) {
			const height = noise.fractal(column * NOISE_SCALE, row * NOISE_SCALE, FRACTAL_OPTIONS)
			const shade = 0.88 + noise.at(column * 0.08, row * 0.08) * 0.24
			let levelIndex = 0
			while (height >= LEVELS[levelIndex].below) levelIndex++
			const [red, green, blue] = LEVELS[levelIndex].color
			const offset = (row * MAP_WIDTH + column) * PIXEL_BYTES
			pixels[offset] = red * shade
			pixels[offset + 1] = green * shade
			pixels[offset + 2] = blue * shade
			pixels[offset + 3] = 255
		}
	}
	return pixels
}

export function drawTerrain(canvas: HTMLCanvasElement, pixels: Uint8ClampedArray<ArrayBuffer>): void {
	canvas.width = MAP_WIDTH
	canvas.height = MAP_HEIGHT
	canvas.getContext('2d')!.putImageData(new ImageData(pixels, MAP_WIDTH, MAP_HEIGHT), 0, 0)
}
