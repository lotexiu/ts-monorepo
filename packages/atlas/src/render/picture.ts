import type { TCanvasContext, TCanvasProgram, TCanvasSize } from '@lotexiu/dom'
import type { TThemeMode } from '@lotexiu/typescript'

export type TPictureRequest = TCanvasSize & { readonly key: string; readonly program: string; readonly mode: TThemeMode; readonly detail?: number }

export type TPictureResponse = { readonly key: string; readonly picture: ImageBitmap | undefined }

const SCENE_FACTOR = 2
const WARM_FRAMES = 24
const FRAME_SECONDS = 1 / 12
const START_SECONDS = 12

export function drawPicture(target: TCanvasContext, program: TCanvasProgram | undefined, mode: TThemeMode, size: TCanvasSize, detail: number = SCENE_FACTOR): void {
	if (program === undefined) return
	const scene = typeof OffscreenCanvas === 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(1, 1)
	scene.width = size.width * detail
	scene.height = size.height * detail
	const context = (scene as HTMLCanvasElement).getContext('2d')
	if (context === null) return
	const runtime = program.create({ width: scene.width, height: scene.height })
	for (let index = 0; index < WARM_FRAMES; index++) {
		if (program.keepsPreviousFrame !== true) context.clearRect(0, 0, scene.width, scene.height)
		runtime.frame({ context, width: scene.width, height: scene.height, seconds: START_SECONDS + index * FRAME_SECONDS, deltaSeconds: FRAME_SECONDS, pointer: undefined, color: '#ffffff', settings: { mode }, animated: true })
	}
	target.imageSmoothingQuality = 'high'
	target.drawImage(scene, 0, 0, size.width, size.height)
}
