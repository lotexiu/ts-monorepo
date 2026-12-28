import { Signal } from '@lotexiu/typescript'
import { colorFilter, colorFilterMode, cursorFinder, dwellClick, flashOnNotice, highContrast, largeCursor, largeTargets, narratorEnabled, plainFont, reduceMotion, solidSurfaces, soundCaptions, strongFocus, textScale, textSpacing } from './preferences'

type TSwitchable<Value> = { readonly read: () => Value; readonly write: (value: Value) => void; readonly standard: Value }

const switchable = <Value>(value: { (): Value; set(next: Value): void }, standard: Value): TSwitchable<Value> => ({ read: () => value(), write: (next) => value.set(next), standard })

const SWITCHABLES = {
	textScale: switchable<number>(textScale, 1),
	textSpacing: switchable(textSpacing, false),
	plainFont: switchable(plainFont, false),
	highContrast: switchable(highContrast, false),
	solidSurfaces: switchable(solidSurfaces, false),
	colorFilter: switchable<string | undefined>(colorFilter, 'none'),
	colorFilterMode: switchable<string | undefined>(colorFilterMode, 'correct'),
	reduceMotion: switchable(reduceMotion, false),
	largeCursor: switchable(largeCursor, false),
	flashOnNotice: switchable(flashOnNotice, false),
	soundCaptions: switchable(soundCaptions, false),
	strongFocus: switchable(strongFocus, false),
	largeTargets: switchable(largeTargets, false),
	dwellClick: switchable(dwellClick, false),
	cursorFinder: switchable(cursorFinder, false),
	narratorEnabled: switchable(narratorEnabled, false),
}

type TSwitchables = typeof SWITCHABLES
type TSettingName = keyof TSwitchables
type TProfileSettings = { readonly [Name in TSettingName]?: TSwitchables[Name]['standard'] }

export type TAccessibilityProfile = { readonly id: string; readonly label: string; readonly summary: string; readonly icon: string; readonly settings: TProfileSettings }

export const ACCESSIBILITY_PROFILES: readonly TAccessibilityProfile[] = [
	{ id: 'low-vision', label: 'Baixa visão', summary: 'Texto maior, alto contraste, sem transparência e cursor grande.', icon: 'ZoomIn', settings: { textScale: 1.3, highContrast: true, solidSurfaces: true, largeCursor: true } },
	{ id: 'color-blind', label: 'Daltonismo', summary: 'Separa vermelho de verde. O tipo se troca em Visão.', icon: 'Pipette', settings: { colorFilter: 'deuteranopia', colorFilterMode: 'correct' } },
	{ id: 'reading', label: 'Leitura e dislexia', summary: 'Letra simples, mais espaço entre letras e linhas, fundo liso.', icon: 'BookOpen', settings: { plainFont: true, textSpacing: true, solidSurfaces: true } },
	{ id: 'motion', label: 'Sensível a movimento', summary: 'Para o fundo, as aberturas e as transições.', icon: 'Waves', settings: { reduceMotion: true } },
	{ id: 'hearing', label: 'Surdez', summary: 'Legenda os sons e pisca a borda da tela nos avisos.', icon: 'Captions', settings: { soundCaptions: true, flashOnNotice: true } },
	{ id: 'motor', label: 'Mobilidade reduzida', summary: 'Alvos maiores e clique ao parar o ponteiro.', icon: 'MousePointerClick', settings: { largeTargets: true, dwellClick: true, cursorFinder: true } },
	{ id: 'keyboard', label: 'Só teclado', summary: 'Contorno forte em volta de onde você está.', icon: 'Keyboard', settings: { strongFocus: true } },
	{ id: 'blind', label: 'Leitor de tela', summary: 'Mostra por escrito o que um leitor de tela diria.', icon: 'AudioLines', settings: { narratorEnabled: true } },
]

const settingsOf = (profile: TAccessibilityProfile): readonly (readonly [TSettingName, unknown])[] => Object.entries(profile.settings) as [TSettingName, unknown][]

const switchableOf = (name: TSettingName): TSwitchable<unknown> => SWITCHABLES[name] as TSwitchable<unknown>

export const isProfileActive = (profile: TAccessibilityProfile): boolean => settingsOf(profile).map(([name, wanted]) => switchableOf(name).read() === wanted).every((matches) => matches)

export function toggleProfile(profile: TAccessibilityProfile): void {
	const leaving = Signal.untracked(() => isProfileActive(profile))
	const others = ACCESSIBILITY_PROFILES.filter((other) => other.id !== profile.id && Signal.untracked(() => isProfileActive(other)))
	const stillNeeded = new Set(others.flatMap((other) => settingsOf(other).map(([name]) => name)))
	Signal.batch(() => {
		for (const [name, wanted] of settingsOf(profile)) {
			if (!leaving) switchableOf(name).write(wanted)
			else if (!stillNeeded.has(name)) switchableOf(name).write(switchableOf(name).standard)
		}
	})
}

export const hasChanges = (): boolean => Object.values(SWITCHABLES).map((setting) => (setting as TSwitchable<unknown>).read() !== setting.standard).some((changed) => changed)

export function restoreStandards(): void {
	Signal.batch(() => Object.values(SWITCHABLES).forEach((setting) => (setting as TSwitchable<unknown>).write(setting.standard)))
}
