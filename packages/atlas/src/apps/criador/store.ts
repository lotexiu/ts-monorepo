import { persistedSignal } from '../../core/persisted'
import { TEMPLATES } from './templates'
import type { TAppSource } from './templates'

export type TUserApp = TAppSource & { readonly id: string; readonly name: string }

export type TDraft = TAppSource & { readonly id: string | null; readonly name: string }

const hasText = (stored: unknown, fields: readonly string[]): boolean => typeof stored === 'object' && stored !== null && fields.every((field) => typeof (stored as Record<string, unknown>)[field] === 'string')

const SOURCE_FIELDS = ['name', 'html', 'style', 'script']

export const userApps = persistedSignal<readonly TUserApp[]>('atlas.userApps', [], (stored) => Array.isArray(stored) && stored.every((entry) => hasText(entry, ['id', ...SOURCE_FIELDS])))

export const draft = persistedSignal<TDraft>('atlas.userApps.draft', { id: null, ...TEMPLATES.counter.source, name: TEMPLATES.counter.label }, (stored) => hasText(stored, SOURCE_FIELDS))
