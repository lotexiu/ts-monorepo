import type { TCanvasFrame, TCanvasProgram, TCanvasRuntime } from '@lotexiu/dom'

export type TEffectContext = TCanvasFrame

export type TEffectRuntime = Required<TCanvasRuntime>

export type TEffectDefinition = TCanvasProgram & {
	readonly id: string
	readonly label: string
	readonly description: string
	readonly libraries: readonly string[]
}
