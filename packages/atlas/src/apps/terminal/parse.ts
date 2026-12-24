export type TCommandLine = { readonly name: string; readonly words: readonly string[]; readonly target?: { readonly path: string; readonly append: boolean } }

const WORD_PATTERN = /"([^"]*)"|'([^']*)'|(>>?)|([^\s"'>]+)/g

export function parseCommand(text: string): TCommandLine | undefined {
	const words: string[] = []
	let append: boolean | undefined
	let path: string | undefined
	for (const [, double, single, arrow, bare] of text.matchAll(WORD_PATTERN)) {
		if (arrow !== undefined) {
			append = arrow === '>>'
			continue
		}
		const word = double ?? single ?? bare
		if (append !== undefined && path === undefined) path = word
		else words.push(word)
	}
	const [name, ...rest] = words
	if (name === undefined) return undefined
	return { name: name.toLowerCase(), words: rest, target: path === undefined ? undefined : { path, append: append === true } }
}
