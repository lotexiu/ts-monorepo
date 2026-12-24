import { Combobox, computed, signal } from '@lotexiu/typescript'
import { CATEGORY_LABELS } from '../../core/types'
import type { TAppCategory, TAppDefinition } from '../../core/types'
import { appsUsing, hasEveryWord, LIBRARY_PARTS, PART_BY_NAME } from '../biblioteca/parts'
import { appList } from '../registry'

export type TCategoryFilter = TAppCategory | 'todos'

export type TVitrineCard = { readonly app: TAppDefinition; readonly badges: readonly string[]; readonly hidden: readonly string[] }

type TPartOption = { readonly value: string; readonly label: string }

const EVERYTHING = 'todos'
const BADGES_SHOWN = 3

export function createVitrineFilter() {
	const query = signal('')
	const category = signal<TCategoryFilter>(EVERYTHING)
	const part = signal<string | undefined>(undefined)
	const expanded = signal<string | undefined>(undefined)
	const apps = computed(() => appList().filter((app) => app.id !== 'vitrine'))
	const options = computed((): readonly TPartOption[] =>
		LIBRARY_PARTS.map(({ name }) => ({ name, count: appsUsing(apps(), name).length }))
			.filter(({ count }) => count > 0)
			.sort((left, right) => left.name.localeCompare(right.name))
			.map(({ name, count }) => ({ value: name, label: `${name} (${count})` }))
	)
	const passes = (app: TAppDefinition): boolean => {
		const chosen = part()
		return (category() === EVERYTHING || app.category === category()) && (chosen === undefined || app.libraries.includes(chosen)) && hasEveryWord(query(), app.title, app.summary, CATEGORY_LABELS[app.category], ...app.libraries)
	}
	const cardOf = (app: TAppDefinition): TVitrineCard => {
		const chosen = part()
		const ordered = chosen === undefined ? app.libraries : [chosen, ...app.libraries.filter((library) => library !== chosen)]
		const shown = expanded() === app.id || ordered.length <= BADGES_SHOWN + 1 ? ordered.length : BADGES_SHOWN
		return { app, badges: ordered.slice(0, shown), hidden: ordered.slice(shown) }
	}
	return {
		query,
		category,
		part,
		picker: new Combobox<TPartOption, string>({ items: options, value: part }),
		categories: computed((): readonly { readonly value: TCategoryFilter; readonly label: string }[] => [
			{ value: EVERYTHING, label: 'Todos' },
			...[...new Set(apps().map((app) => app.category))].map((value) => ({ value, label: CATEGORY_LABELS[value] })),
		]),
		cards: computed(() => apps().filter(passes).map(cardOf)),
		partSummary: computed(() => (part() === undefined ? undefined : PART_BY_NAME.get(part()!)?.summary)),
		choosePart: (name: string) => part.set(part() === name ? undefined : name),
		expand: (app: string) => expanded.set(app),
		clear: () => {
			query.set('')
			category.set(EVERYTHING)
			part.set(undefined)
		},
	}
}

export type TVitrineFilter = ReturnType<typeof createVitrineFilter>
