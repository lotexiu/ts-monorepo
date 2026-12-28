import { IdUtils, signal } from '@lotexiu/typescript'
import type { TCanvasSettings } from '@lotexiu/dom'

export type TSoundCaptions = { readonly ambience?: string; readonly events: Readonly<Record<string, string>> }

export type TCaption = { readonly id: string; readonly text: string; readonly side: 'left' | 'center' | 'right' }

const CAPTIONS_AT_ONCE = 3
const EVENT_MILLISECONDS = 2600
const SIDE_FROM = 0.3

export const BACKDROP_CAPTIONS: Readonly<Record<string, TSoundCaptions>> = {
	'background:clock': { events: { tick: 'tique-taque', strike: 'batida de metal', dock: 'engrenagem encaixando' } },
	'background:contour': { events: { pulse: 'pulso grave de sonar' } },
	'background:deco': { ambience: 'piano distante', events: { burst: 'taças tocando' } },
	'background:forest': { ambience: 'bichos da floresta', events: { scatter: 'sininhos se espalhando' } },
	'background:ink': { ambience: 'bambu batendo ao longe', events: { drip: 'gota caindo' } },
	'background:ocean': { ambience: 'ondas do mar', events: { bubbles: 'bolhas subindo' } },
	'background:rain': { ambience: 'chuva e trovão ao longe', events: { drop: 'pingos na poça' } },
	'background:sakura': { ambience: 'sino dos ventos', events: {} },
	'background:space': { ambience: 'zumbido do espaço', events: { meteor: 'meteoro passando' } },
	'background:stained': { ambience: 'sino distante', events: { ring: 'sino de igreja' } },
	'background:vaporwave': { events: { warp: 'acorde desacelerando' } },
}

export const shownCaptions = signal<readonly TCaption[]>([])

const timers = new Map<string, ReturnType<typeof setTimeout>>()

function dismiss(id: string): void {
	clearTimeout(timers.get(id))
	timers.delete(id)
	shownCaptions.set(shownCaptions().filter((caption) => caption.id !== id))
}

export const sideOf = ({ pan }: TCanvasSettings): TCaption['side'] => (typeof pan !== 'number' || Math.abs(pan) < SIDE_FROM ? 'center' : pan < 0 ? 'left' : 'right')

export function showCaption(text: string, side: TCaption['side'] = 'center', milliseconds = EVENT_MILLISECONDS): void {
	const repeated = shownCaptions().find((caption) => caption.text === text && caption.side === side)
	const caption = repeated ?? { id: IdUtils.short(), text, side }
	if (repeated === undefined) {
		shownCaptions().slice(0, Math.max(0, shownCaptions().length + 1 - CAPTIONS_AT_ONCE)).forEach((oldest) => dismiss(oldest.id))
		shownCaptions.set([...shownCaptions(), caption])
	}
	clearTimeout(timers.get(caption.id))
	timers.set(caption.id, setTimeout(() => dismiss(caption.id), milliseconds))
}

export const clearCaptions = (): void => shownCaptions().forEach((caption) => dismiss(caption.id))
