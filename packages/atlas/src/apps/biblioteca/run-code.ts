import * as brazil from '@lotexiu/br'
import * as library from '@lotexiu/typescript'

export type TRunLine = { readonly kind: 'text' | 'problem'; readonly text: string }

const NAMES = { ...brazil, ...library }
const LONGEST_LINE = 2000

function described(value: unknown): string {
	if (typeof value === 'string') return value
	if (value instanceof Error) return `${value.name}: ${value.message}`
	if (typeof value === 'function' || typeof value === 'symbol' || typeof value === 'bigint' || value === undefined) return String(value)
	try {
		return JSON.stringify(value, (_key, inner: unknown) => (typeof inner === 'bigint' ? String(inner) : inner instanceof Map ? [...inner] : inner instanceof Set ? [...inner] : inner)) ?? String(value)
	} catch {
		return String(value)
	}
}

export async function runCode(code: string, emit: (line: TRunLine) => void): Promise<void> {
	const write = (kind: TRunLine['kind']) => (...values: readonly unknown[]) => emit({ kind, text: values.map(described).join(' ').slice(0, LONGEST_LINE) })
	const output = { log: write('text'), info: write('text'), warn: write('text'), error: write('problem') }
	const names = Object.keys(NAMES)
	try {
		const run = new Function('console', ...names, `return (async () => {\n${code}\n})()`) as (...values: readonly unknown[]) => Promise<unknown>
		await run(output, ...Object.values(NAMES))
	} catch (caught) {
		output.error(caught)
	}
}
