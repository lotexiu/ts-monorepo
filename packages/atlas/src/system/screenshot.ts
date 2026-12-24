import { notify } from '../core/notifications'
import { SCREENSHOTS_FOLDER, PICTURES } from './files/samples'
import { createFile, ensureFolder } from './files/store'
import { ROOT } from './files/tree'
import { canvasBlob } from './images'

const SETTLE_MILLISECONDS = 350

export const screenshotsAreSupported = (): boolean => typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function'

export async function takeScreenshot(): Promise<boolean> {
	if (!screenshotsAreSupported()) {
		notify('Captura indisponível', 'Este navegador não deixa a página capturar a tela.')
		return false
	}
	let stream: MediaStream
	try {
		stream = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'browser' }, audio: false, preferCurrentTab: true } as DisplayMediaStreamOptions)
	} catch {
		return false
	}
	try {
		const video = document.createElement('video')
		video.muted = true
		video.srcObject = stream
		await video.play()
		await new Promise((resolve) => setTimeout(resolve, SETTLE_MILLISECONDS))
		const canvas = document.createElement('canvas')
		canvas.width = video.videoWidth
		canvas.height = video.videoHeight
		canvas.getContext('2d')?.drawImage(video, 0, 0)
		const blob = await canvasBlob(canvas, 'image/png')
		if (blob === undefined) return false
		const moment = new Date().toLocaleString('pt-BR').replace(', ', ' ').replaceAll('/', '-').replaceAll(':', 'h')
		const file = await createFile(ensureFolder(SCREENSHOTS_FOLDER, 'Capturas de tela', ensureFolder(PICTURES, 'Imagens', ROOT)), `Tela ${moment}.png`, blob)
		if (file === undefined) return false
		notify('Captura guardada', `${file.name} está em Imagens, na pasta Capturas de tela.`)
		return true
	} finally {
		stream.getTracks().forEach((track) => track.stop())
	}
}
