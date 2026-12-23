import type { THelpSection } from '../apps/help/types'

export type TFramework = {
	readonly id: 'react' | 'angular' | 'svelte'
	readonly name: string
	readonly reactiveReader: { readonly name: string; readonly summary: string }
	readonly help: {
		readonly adapterRole: string
		readonly readingParagraph: string
		readonly readingCode: string
		readonly lifecycleSection: THelpSection
		readonly windowBinding: string
		readonly windowCode: string
		readonly controlCode: string
		readonly virtualCode: string
		readonly panZoomBinding: string
		readonly panZoomCode: string
	}
}
