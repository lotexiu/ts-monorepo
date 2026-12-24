import { Decimal } from '@lotexiu/typescript'

type TToken = { readonly kind: 'number'; readonly value: Decimal } | { readonly kind: 'symbol'; readonly value: string }

type TReader = { readonly tokens: readonly TToken[]; position: number }

const DIVISION_SCALE = 16
const LARGEST_EXPONENT = 512
const SHOWN_DECIMALS = 12
const HUNDRED = Decimal.from(100)
const TOKEN_PATTERN = /\s*(?:(\d+(?:[.,]\d+)?|[.,]\d+)|(raiz)|([-+*/×÷^%()−√xX:]))/y
const SAME_SYMBOL: Readonly<Record<string, string>> = { '×': '*', x: '*', X: '*', '÷': '/', ':': '/', '−': '-', '√': 'raiz' }

function readTokens(text: string): readonly TToken[] | undefined {
	const source = text.trim()
	const tokens: TToken[] = []
	TOKEN_PATTERN.lastIndex = 0
	while (TOKEN_PATTERN.lastIndex < source.length) {
		const match = TOKEN_PATTERN.exec(source)
		if (match === null) return undefined
		const [, number, word, symbol] = match
		if (number !== undefined) {
			const value = Decimal.tryParse(number.replace(',', '.').replace(/^\./, '0.'))
			if (value === undefined) return undefined
			tokens.push({ kind: 'number', value })
		} else tokens.push({ kind: 'symbol', value: word ?? SAME_SYMBOL[symbol] ?? symbol })
	}
	return tokens
}

function take(reader: TReader, ...symbols: readonly string[]): string | undefined {
	const token = reader.tokens[reader.position]
	if (token?.kind !== 'symbol' || !symbols.includes(token.value)) return undefined
	reader.position += 1
	return token.value
}

function readSum(reader: TReader): Decimal {
	let total = readProduct(reader)
	for (let symbol = take(reader, '+', '-'); symbol !== undefined; symbol = take(reader, '+', '-')) {
		const operand = readProduct(reader)
		const isShare = reader.tokens[reader.position - 1].value === '%' && reader.tokens[reader.position - 1].kind === 'symbol'
		const amount = isShare ? total.multiply(operand) : operand
		total = symbol === '+' ? total.add(amount) : total.subtract(amount)
	}
	return total
}

function readProduct(reader: TReader): Decimal {
	let total = readSigned(reader)
	for (let symbol = take(reader, '*', '/'); symbol !== undefined; symbol = take(reader, '*', '/')) {
		const operand = readSigned(reader)
		if (symbol === '/' && operand.equals(0)) throw new RangeError('Não dá para dividir por zero')
		total = symbol === '*' ? total.multiply(operand) : total.divide(operand, DIVISION_SCALE).strip()
	}
	return total
}

function readSigned(reader: TReader): Decimal {
	if (take(reader, '-') !== undefined) return readSigned(reader).negate()
	if (take(reader, '+') !== undefined) return readSigned(reader)
	return readPower(reader)
}

function readPower(reader: TReader): Decimal {
	const base = readShare(reader)
	if (take(reader, '^') === undefined) return base
	const exponent = readSigned(reader).toNumber()
	if (!Number.isInteger(exponent) || Math.abs(exponent) > LARGEST_EXPONENT) throw new RangeError('O expoente precisa ser inteiro e pequeno')
	if (exponent >= 0) return base.pow(exponent)
	if (base.equals(0)) throw new RangeError('Não dá para dividir por zero')
	return Decimal.from(1).divide(base.pow(-exponent), DIVISION_SCALE).strip()
}

function readShare(reader: TReader): Decimal {
	let value = readValue(reader)
	while (take(reader, '%') !== undefined) value = value.divide(HUNDRED, value.scale + 2).strip()
	return value
}

function readValue(reader: TReader): Decimal {
	if (take(reader, 'raiz') !== undefined) {
		const radicand = readValue(reader).toNumber()
		if (radicand < 0) throw new RangeError('Raiz de número negativo')
		return Decimal.parse(Math.sqrt(radicand).toFixed(SHOWN_DECIMALS)).strip()
	}
	if (take(reader, '(') !== undefined) {
		const inside = readSum(reader)
		if (take(reader, ')') === undefined && reader.position < reader.tokens.length) throw new SyntaxError('Falta fechar um parêntese')
		return inside
	}
	const token = reader.tokens[reader.position]
	if (token?.kind !== 'number') throw new SyntaxError('Conta incompleta')
	reader.position += 1
	return token.value
}

export function evaluate(text: string): Decimal {
	const tokens = readTokens(text)
	if (tokens === undefined) throw new SyntaxError('Não entendi essa conta')
	const reader: TReader = { tokens, position: 0 }
	const result = readSum(reader)
	if (reader.position < tokens.length) throw new SyntaxError('Não entendi essa conta')
	return result
}

export function tryEvaluate(text: string): Decimal | undefined {
	try {
		return evaluate(text)
	} catch {
		return undefined
	}
}

export const isCalculation = (text: string): boolean => /\d/.test(text) && /[-+*/×÷^%√x:]|raiz/i.test(text.trim().slice(1))

export function formatResult(result: Decimal): string {
	const rounded = result.scale > SHOWN_DECIMALS ? result.toScale(SHOWN_DECIMALS) : result
	const [whole, decimals] = rounded.strip().toString().split('.')
	const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
	return decimals === undefined ? grouped : `${grouped},${decimals}`
}

export const plainResult = (result: Decimal): string => (result.scale > SHOWN_DECIMALS ? result.toScale(SHOWN_DECIMALS) : result).strip().toString().replace('.', ',')
