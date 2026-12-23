import { Language, TypescriptLang } from '@lotexiu/typescript'

export type TSegment = { readonly text: string; readonly kind: string }

export type THighlight = { readonly segments: readonly TSegment[]; readonly openLine: number | null }

const language = Language.define(TypescriptLang)

export function highlight(source: string): THighlight {
	try {
		const { tokens, diagnostics } = language.analyze(source)
		const segments: TSegment[] = []
		let cursor = 0
		for (const token of tokens) {
			if (token.start < cursor) continue
			if (token.start > cursor) segments.push({ text: source.slice(cursor, token.start), kind: 'plain' })
			segments.push({ text: source.slice(token.start, token.end), kind: token.kind })
			cursor = token.end
		}
		if (cursor < source.length) segments.push({ text: source.slice(cursor), kind: 'plain' })
		return { segments, openLine: diagnostics.find((diagnostic) => diagnostic.rule === 'unclosed-scope')?.line ?? null }
	} catch {
		return { segments: [{ text: source, kind: 'plain' }], openLine: null }
	}
}
