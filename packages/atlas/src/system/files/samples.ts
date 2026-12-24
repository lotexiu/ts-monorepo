import type { TThemeMode } from '@lotexiu/typescript'
import { requestPicture } from '../../render/picture-client'
import { ROOT } from './tree'
import type { TEntry } from './types'

export const DESKTOP = 'area-de-trabalho'
export const DESKTOP_NAME = 'Área de trabalho'
export const DOCUMENTS = 'documentos'
export const PICTURES = 'imagens'
export const DOWNLOADS = 'downloads'
export const CAMERA_FOLDER = 'fotos'
export const SCREENSHOTS_FOLDER = 'capturas'

const BASE_FOLDERS: readonly string[] = [DESKTOP, DOCUMENTS, PICTURES, DOWNLOADS]

export const isBaseFolder = (id: string): boolean => BASE_FOLDERS.includes(id)

const PICTURE_SIZE = { width: 1600, height: 1000 }
const PICTURE_QUALITY = 0.9
const PICTURE_ESTIMATE = 240_000

const TEXTS: Readonly<Record<string, string>> = {
	welcome: `Olá!

Este é o Atlas, um desktop que roda inteiro no seu navegador.

Coisas para experimentar:
- Ctrl + K procura aplicativos, arquivos, temas e faz contas.
- Em Câmera dá para tirar uma foto e usar como foto de perfil.
- Em Arquivos, arraste algo do seu computador para dentro da janela, ou um arquivo dela para a área de trabalho.
- Ctrl + / mostra todos os atalhos de teclado e deixa mudar vários deles.
- O Terminal entende "ajuda".
- Alt + Q troca de janela, Alt + setas encaixam.

Tudo que você salva fica só neste navegador: nada é enviado.
`,
	shopping: `Lista de compras

[ ] café
[ ] pão
[ ] queijo
[x] paciência
`,
	ideas: `# Ideias

* Um tema novo por estação do ano
* Aprender três constelações: Órion, Cruzeiro do Sul e Escorpião (estão no tema Espaço)
* Anotar aqui o que faltar na mesa
`,
}

const SAMPLE_PICTURES: readonly (readonly [name: string, program: string, mode: TThemeMode])[] = [
	['Constelações.jpg', 'space', 'dark'],
	['Fundo do mar.jpg', 'ocean', 'dark'],
	['Cerejeiras.jpg', 'sakura', 'light'],
	['Noite de chuva.jpg', 'rain', 'dark'],
	['Vaga-lumes.jpg', 'forest', 'dark'],
	['Vitral.jpg', 'stained', 'dark'],
	['Montanhas a nanquim.jpg', 'ink', 'light'],
	['Curvas de nível.jpg', 'contour', 'light'],
]

export const desktopFolder = (moment: number): TEntry => ({ id: DESKTOP, name: DESKTOP_NAME, parent: ROOT, kind: 'folder', type: '', size: 0, modified: moment })

export function sampleEntries(moment: number): readonly TEntry[] {
	const folder = (id: string, name: string, parent = ROOT): TEntry => ({ id, name, parent, kind: 'folder', type: '', size: 0, modified: moment })
	const text = (sample: string, name: string): TEntry => ({ id: `exemplo-${sample}`, name, parent: DOCUMENTS, kind: 'file', type: 'text/plain', size: new Blob([TEXTS[sample]]).size, modified: moment, sample: `text:${sample}` })
	return [
		desktopFolder(moment),
		folder(DOCUMENTS, 'Documentos'),
		folder(PICTURES, 'Imagens'),
		folder(DOWNLOADS, 'Downloads'),
		folder(CAMERA_FOLDER, 'Câmera', PICTURES),
		folder(SCREENSHOTS_FOLDER, 'Capturas de tela', PICTURES),
		text('welcome', 'Leia-me.txt'),
		text('shopping', 'Compras.txt'),
		text('ideas', 'Ideias.md'),
		...SAMPLE_PICTURES.map(([name, program, mode]): TEntry => ({ id: `exemplo-${program}`, name, parent: PICTURES, kind: 'file', type: 'image/jpeg', size: PICTURE_ESTIMATE, modified: moment, sample: `picture:${program}:${mode}` })),
	]
}

export async function createSample(sample: string, size = PICTURE_SIZE): Promise<Blob | undefined> {
	const [kind, name, mode] = sample.split(':')
	if (kind === 'text') return new Blob([TEXTS[name] ?? ''], { type: 'text/plain' })
	const picture = await requestPicture(`background:${name}`, mode as TThemeMode, size)
	if (picture === undefined) return undefined
	const canvas = new OffscreenCanvas(size.width, size.height)
	const context = canvas.getContext('2d')
	if (context === null) return undefined
	context.fillStyle = mode === 'dark' ? '#0b0d14' : '#f6f3ea'
	context.fillRect(0, 0, size.width, size.height)
	context.drawImage(picture, 0, 0)
	return canvas.convertToBlob({ type: 'image/jpeg', quality: PICTURE_QUALITY })
}
