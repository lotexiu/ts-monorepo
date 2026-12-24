import { ArrayUtils, StringUtils } from '@lotexiu/typescript'
import type { TAppDefinition } from '../../core/types'
import { DESK_PARTS, LIBRARY_INFO } from '../../core/library-info'
import type { TLibraryGroup } from '../../core/library-info'
import { EXAMPLE_BY_NAME } from './examples'

export type TLibraryPart = { readonly name: string; readonly package: string; readonly group: TLibraryGroup; readonly summary: string; readonly usedByDesk: boolean; readonly hasExample: boolean }

export type TPartGroup = { readonly name: TLibraryGroup; readonly parts: readonly TLibraryPart[] }

export const LIBRARY_PARTS: readonly TLibraryPart[] = Object.entries(LIBRARY_INFO).map(([name, info]) => ({ name, ...info, usedByDesk: DESK_PARTS.has(name), hasExample: EXAMPLE_BY_NAME.has(name) }))

export const PART_BY_NAME: ReadonlyMap<string, TLibraryPart> = new Map(LIBRARY_PARTS.map((part) => [part.name, part]))

export const plainText = (text: string): string => StringUtils.noAccent(text).toLowerCase()

export function hasEveryWord(query: string, ...texts: readonly string[]): boolean {
	const everything = plainText(texts.join(' '))
	return plainText(query).split(/\s+/).every((word) => everything.includes(word))
}

export const appsUsing = (apps: readonly TAppDefinition[], part: string): readonly TAppDefinition[] => apps.filter((app) => app.libraries.includes(part))

export function groupsMatching(query: string): readonly TPartGroup[] {
	const found = LIBRARY_PARTS.filter((part) => hasEveryWord(query, part.name, part.summary, part.group, part.package))
	return Object.entries(ArrayUtils.groupBy(found, (part) => part.group)).map(([name, parts]) => ({ name: name as TLibraryGroup, parts }))
}
