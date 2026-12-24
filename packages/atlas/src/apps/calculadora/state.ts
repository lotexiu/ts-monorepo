import { computed, IdUtils, signal } from '@lotexiu/typescript'
import { evaluate, formatResult, isCalculation, plainResult, tryEvaluate } from './evaluate'

export type TCalculation = { readonly id: string; readonly expression: string; readonly result: string; readonly plain: string }

export const CALCULATOR_KEYS: readonly (readonly [label: string, kind: 'digit' | 'operator' | 'action', name?: string])[] = [
	['C', 'action', 'Limpar'], ['⌫', 'action', 'Apagar'], ['%', 'operator', 'Por cento'], ['÷', 'operator', 'Dividir'],
	['7', 'digit'], ['8', 'digit'], ['9', 'digit'], ['×', 'operator', 'Multiplicar'],
	['4', 'digit'], ['5', 'digit'], ['6', 'digit'], ['−', 'operator', 'Subtrair'],
	['1', 'digit'], ['2', 'digit'], ['3', 'digit'], ['+', 'operator', 'Somar'],
	['0', 'digit'], [',', 'digit', 'Vírgula'], ['^', 'operator', 'Elevar'], ['=', 'action', 'Calcular'],
	['(', 'operator', 'Abrir parêntese'], [')', 'operator', 'Fechar parêntese'], ['√', 'operator', 'Raiz quadrada'], ['Ans', 'action', 'Último resultado'],
]

const HISTORY_KEPT = 30

export const calculation = signal('')
export const calculationProblem = signal<string | undefined>(undefined)
export const calculations = signal<readonly TCalculation[]>([])

export const calculationPreview = computed(() => {
	if (!isCalculation(calculation())) return ''
	const result = tryEvaluate(calculation())
	return result === undefined ? '' : `= ${formatResult(result)}`
})

export function typeCalculation(text: string): void {
	calculationProblem.set(undefined)
	calculation.set(text)
}

export function solveCalculation(): void {
	const expression = calculation().trim()
	if (expression === '') return
	try {
		const result = evaluate(expression)
		calculations.set([{ id: IdUtils.short(), expression, result: formatResult(result), plain: plainResult(result) }, ...calculations()].slice(0, HISTORY_KEPT))
		calculation.set(plainResult(result))
		calculationProblem.set(undefined)
	} catch (error) {
		calculationProblem.set(error instanceof Error ? error.message : 'Não entendi essa conta')
	}
}

export function pressCalculatorKey(label: string): void {
	if (label === '=') return solveCalculation()
	if (label === 'C') return typeCalculation('')
	if (label === '⌫') return typeCalculation(calculation().slice(0, -1))
	typeCalculation(calculation() + (label === 'Ans' ? (calculations()[0]?.plain ?? '') : label))
}

export function handleCalculatorKey(event: KeyboardEvent): void {
	if (event.key === 'Escape') typeCalculation('')
	if (event.key !== 'Enter' && event.key !== '=') return
	event.preventDefault()
	solveCalculation()
}
