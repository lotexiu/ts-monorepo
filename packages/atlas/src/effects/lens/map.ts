const BYTES_PER_PIXEL = 4
const CHANNEL_MIDDLE = 128
const CHANNEL_RANGE = 127
const RIM_START = 0.74

export type TLensMap = { readonly url: string; readonly scale: number }

function refractedOffset(ratio: number, magnification: number): number {
	const body = ratio * (1 / magnification - 1 + (1 - 1 / magnification) * ratio * ratio)
	const rim = ratio > RIM_START ? 0.16 * Math.sin((Math.PI * (ratio - RIM_START)) / (1 - RIM_START)) : 0
	return body + rim
}

export function createLensMap(diameter: number, magnification: number): TLensMap {
	const radius = diameter / 2
	const field = new Float32Array(diameter * diameter * 2)
	let largest = 0
	for (let row = 0; row < diameter; row++) {
		for (let column = 0; column < diameter; column++) {
			const deltaX = column + 0.5 - radius
			const deltaY = row + 0.5 - radius
			const distance = Math.hypot(deltaX, deltaY)
			const ratio = distance / radius
			if (ratio >= 1 || distance === 0) continue
			const offset = refractedOffset(ratio, magnification) * radius
			const index = (row * diameter + column) * 2
			field[index] = (deltaX / distance) * offset
			field[index + 1] = (deltaY / distance) * offset
			largest = Math.max(largest, Math.abs(field[index]), Math.abs(field[index + 1]))
		}
	}
	const canvas = document.createElement('canvas')
	canvas.width = diameter
	canvas.height = diameter
	const context = canvas.getContext('2d')
	if (context === null) return { url: '', scale: 0 }
	const image = context.createImageData(diameter, diameter)
	for (let pixel = 0; pixel < diameter * diameter; pixel++) {
		const target = pixel * BYTES_PER_PIXEL
		image.data[target] = CHANNEL_MIDDLE + (field[pixel * 2] / (largest || 1)) * CHANNEL_RANGE
		image.data[target + 1] = CHANNEL_MIDDLE + (field[pixel * 2 + 1] / (largest || 1)) * CHANNEL_RANGE
		image.data[target + 2] = CHANNEL_MIDDLE
		image.data[target + 3] = 255
	}
	context.putImageData(image, 0, 0)
	return { url: canvas.toDataURL(), scale: (largest * 255) / CHANNEL_RANGE }
}
