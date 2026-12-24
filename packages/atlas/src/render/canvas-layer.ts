import { CanvasUtils } from '@lotexiu/dom'
import type { TCanvasThread } from '@lotexiu/dom'
import { playBackdropEvent } from '../audio/backdrop-sound'
import { reportRender } from '../core/threads'
import { deskTheme } from '../themes/engine'
import { backdropSettings, currentBackdropSettings } from './backdrop-look'
import { backdropPace } from './backdrop-pace'
import { createRenderWorker } from './create-worker'
import { PROGRAMS } from './programs/registry'
import { reachesWallpaper } from './wallpaper-pointer'

export type TCanvasLayer = { readonly program: string; readonly layer: 'background' | 'effect'; readonly interactive: boolean }

const isAnimated = () => deskTheme.activeAdjustments().animated !== false

export function mountCanvasLayer(container: HTMLElement, { program, layer, interactive }: TCanvasLayer): () => void {
	const isBackground = layer === 'background'
	const mount = CanvasUtils.mount({
		container,
		program,
		createWorker: createRenderWorker,
		fallback: PROGRAMS.get(program),
		interactive,
		acceptsPointer: isBackground ? reachesWallpaper : undefined,
		animated: isAnimated(),
		settings: currentBackdropSettings(),
		pace: isBackground ? backdropPace() : undefined,
		onReport: (report) => reportRender.cost(layer, report),
		onEvent: isBackground ? (name, detail) => playBackdropEvent(program, name, detail) : undefined,
		onThread: (thread: TCanvasThread) => {
			container.dataset.render = thread
			reportRender.start(layer, program, thread)
		},
	})
	const stops = [
		deskTheme.activeAdjustments.subscribe(() => mount.setAnimated(isAnimated())),
		backdropSettings.subscribe(() => mount.setSettings(backdropSettings())),
		...(isBackground ? [backdropPace.subscribe(() => mount.setPace(backdropPace()))] : []),
	]
	return () => {
		stops.forEach((stop) => stop())
		mount.dispose()
		reportRender.stop(layer)
	}
}
