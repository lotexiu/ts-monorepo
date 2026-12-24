export type THelpSection = { readonly heading?: string; readonly paragraphs: readonly string[]; readonly code?: string }

export type THelpTopic = {
	readonly id: string
	readonly title: string
	readonly group: string
	readonly summary: string
	readonly sections: readonly THelpSection[]
	readonly demo?: string
	readonly panel?: 'keys'
	readonly related: readonly string[]
}
