import { computeTerrainPixels } from './terrain'

self.onmessage = (event: MessageEvent<number>) => {
	const pixels = computeTerrainPixels(event.data)
	self.postMessage(pixels.buffer, { transfer: [pixels.buffer] })
}
