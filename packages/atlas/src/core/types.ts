export type TAppCategory = 'janelas' | 'controles' | 'dados' | 'aparencia' | 'sistema' | 'ajuda' | 'meus'

export type TAppDefinition = {
	readonly id: string
	readonly title: string
	readonly summary: string
	readonly category: TAppCategory
	readonly icon: string
	readonly size: { readonly width: number; readonly height: number }
	readonly libraries: readonly string[]
	readonly helpTopic: string
	readonly severalWindows?: boolean
}

export type TAppWindowData = {
	readonly app: TAppDefinition
}

export const CATEGORY_LABELS: Readonly<Record<TAppCategory, string>> = {
	janelas: 'Janelas',
	controles: 'Controles',
	dados: 'Dados e gráficos',
	aparencia: 'Aparência',
	sistema: 'Sistema',
	ajuda: 'Ajuda',
	meus: 'Meus apps',
}
