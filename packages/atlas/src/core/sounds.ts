import { Subscription } from '@lotexiu/typescript'
import { audioContext } from '../audio/context'
import { desk } from './desk'
import { notificationShown } from './notifications'
import { isBoolean, persistedSignal } from './persisted'

export const soundsEnabled = persistedSignal('atlas.sounds', false, isBoolean)

const NOTE_SECONDS = 0.09
const LOUDNESS = 0.08

export const tunePlayed = new Subscription<string>()

export function playTune(frequencies: readonly number[], caption: string): void {
	tunePlayed.notify(caption)
	if (!soundsEnabled()) return
	const context = audioContext()
	if (context === undefined) return
	frequencies.forEach((frequency, index) => {
		const start = context.currentTime + index * NOTE_SECONDS
		const tone = context.createOscillator()
		const volume = context.createGain()
		tone.type = 'triangle'
		tone.frequency.value = frequency
		volume.gain.setValueAtTime(LOUDNESS, start)
		volume.gain.exponentialRampToValueAtTime(0.001, start + NOTE_SECONDS * 2)
		tone.connect(volume).connect(context.destination)
		tone.start(start)
		tone.stop(start + NOTE_SECONDS * 2)
	})
}

export function installSounds(): () => void {
	let openWindows = desk.windows().length
	const stops = [
		desk.windows.subscribe(() => {
			const count = desk.windows().length
			if (count !== openWindows) count > openWindows ? playTune([440, 660], 'janela abrindo') : playTune([660, 440], 'janela fechando')
			openWindows = count
		}),
		notificationShown.subscribe(() => playTune([880, 1175, 1568], 'aviso de notificação')),
	]
	return () => stops.forEach((stop) => stop())
}
