import { Color, ColorUtils, computed, signal } from '@lotexiu/typescript'

export type TContrastGrade = { readonly label: string; readonly minimum: number; readonly passes: boolean }

const GRADES = [
	{ label: 'Texto comum (AA)', minimum: 4.5 },
	{ label: 'Texto grande e ícones (AA)', minimum: 3 },
	{ label: 'Texto comum (AAA)', minimum: 7 },
	{ label: 'Texto grande (AAA)', minimum: 4.5 },
] as const

const COMMON_TEXT = 4.5
const STEPS = 100
const EXTREMES = ['#000000', '#ffffff'] as const

export const inkColor = signal('#8a8a8a')
export const paperColor = signal('#ffffff')

export function readableInk(ink: string, paper: string, minimum = COMMON_TEXT): string | undefined {
	const background = new Color(paper)
	const candidates = EXTREMES.flatMap((extreme) => {
		for (let step = 0; step <= STEPS; step += 1) {
			const hex = ColorUtils.toHex(ColorUtils.mix(new Color(ink), new Color(extreme), step / STEPS, 'oklab'))
			if (ColorUtils.contrast(new Color(hex), background) >= minimum) return [{ hex, step }]
		}
		return []
	})
	return candidates.sort((first, second) => first.step - second.step)[0]?.hex
}

export const contrastRatio = computed(() => ColorUtils.contrast(new Color(inkColor()), new Color(paperColor())))

export const contrastLabel = computed(() => `${contrastRatio().toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} para 1`)

export const contrastGrades = computed<readonly TContrastGrade[]>(() => GRADES.map((grade) => ({ ...grade, passes: contrastRatio() >= grade.minimum })))

export const suggestedInk = computed(() => (contrastRatio() >= COMMON_TEXT ? undefined : readableInk(inkColor(), paperColor())))
