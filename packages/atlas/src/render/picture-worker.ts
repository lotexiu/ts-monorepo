import { drawPicture } from './picture'
import type { TPictureRequest, TPictureResponse } from './picture'
import { PROGRAMS } from './programs/registry'

addEventListener('message', (event: MessageEvent<TPictureRequest>) => {
	const { key, program, mode, width, height, detail } = event.data
	const canvas = new OffscreenCanvas(width, height)
	const context = canvas.getContext('2d')
	if (context !== null) drawPicture(context, PROGRAMS.get(program), mode, { width, height }, detail)
	const response: TPictureResponse = { key, picture: context === null ? undefined : canvas.transferToImageBitmap() }
	;(self as unknown as { postMessage(message: TPictureResponse, transfer: Transferable[]): void }).postMessage(response, response.picture === undefined ? [] : [response.picture])
})
