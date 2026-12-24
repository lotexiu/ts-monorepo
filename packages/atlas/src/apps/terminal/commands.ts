import { StringUtils } from '@lotexiu/typescript'
import { account } from '../../system/account'
import { copyEntry, createFile, createFolder, entries, entryOf, moveEntries, readText, renameEntry, trashEntries, writeContent } from '../../system/files/store'
import { childrenOf, isText, isTrashed, pathOf, resolvePath, ROOT, searchEntries, sizeLabel, sortEntries, TRASH } from '../../system/files/tree'
import type { TEntry } from '../../system/files/types'
import { lockScreen } from '../../system/phase'
import { restart, shutDown, signOut, suspend } from '../../system/power'
import { openAppById } from '../../shell/actions'
import { currentStyleInfo, deskTheme, selectStyle, setMode, styleInfos } from '../../themes/engine'
import { openEntry } from '../arquivos/open'
import { evaluate, formatResult } from '../calculadora/evaluate'
import { appList } from '../registry'
import { parseCommand } from './parse'

export type TTerminalSession = { readonly folder: string; readonly history: readonly string[]; readonly started: number }

export type TCommandResult = { readonly output?: string; readonly folder?: string; readonly clear?: boolean }

type TCommand = { readonly names: readonly string[]; readonly usage: string; readonly summary: string; readonly run: (words: readonly string[], session: TTerminalSession) => TCommandResult | string | Promise<TCommandResult | string> }

const MINUTE_MILLISECONDS = 60_000
const NAME_COLUMN = 26
const LOGO = ['    /\\    ', '   /  \\   ', '  / /\\ \\  ', ' / ____ \\ ', '/_/    \\_\\']

const plain = (text: string): string => StringUtils.noAccent(text).toLowerCase()

function locate(path: string, session: TTerminalSession): string {
	const id = resolvePath(entries(), session.folder, path)
	if (id === undefined) throw new Error(`${path}: não existe`)
	return id
}

function locateFile(path: string | undefined, session: TTerminalSession): TEntry {
	if (path === undefined) throw new Error('Diga o nome do arquivo')
	const entry = entryOf(locate(path, session))
	if (entry === undefined || entry.kind === 'folder') throw new Error(`${path}: é uma pasta`)
	return entry
}

function splitPath(path: string, session: TTerminalSession): readonly [folder: string, name: string] {
	const slash = path.lastIndexOf('/')
	return [slash === -1 ? session.folder : locate(path.slice(0, slash) || '/', session), path.slice(slash + 1)]
}

async function writeTo(path: string, text: string, append: boolean, session: TTerminalSession): Promise<void> {
	const existing = resolvePath(entries(), session.folder, path)
	if (existing === undefined) {
		const [folder, name] = splitPath(path, session)
		await createFile(folder, name.includes('.') ? name : `${name}.txt`, `${text}\n`)
		return
	}
	const { id } = locateFile(path, session)
	await writeContent(id, `${append ? ((await readText(id)) ?? '') : ''}${text}\n`)
}

function describeList(folder: string): string {
	const list = sortEntries(childrenOf(entries(), folder), 'name')
	if (list.length === 0) return '(vazio)'
	return list.map((entry) => (entry.kind === 'folder' ? `${entry.name}/` : `${entry.name.padEnd(NAME_COLUMN)} ${sizeLabel(entry.size)}`)).join('\n')
}

function describeSystem(session: TTerminalSession): string {
	const minutes = Math.max(1, Math.round((Date.now() - session.started) / MINUTE_MILLISECONDS))
	const facts = [
		`${account().name}@atlas`,
		`Tema: ${currentStyleInfo().label}, modo ${deskTheme.mode() === 'dark' ? 'escuro' : 'claro'}`,
		`Tela: ${window.innerWidth} x ${window.innerHeight}`,
		`Arquivos: ${entries().filter((entry) => entry.kind === 'file').length}`,
		`Terminal aberto há ${minutes} min`,
	]
	return LOGO.map((line, index) => `${line}   ${facts[index]}`).join('\n')
}

const found = <Item>(list: readonly Item[], nameOf: (item: Item) => readonly string[], wanted: string): Item | undefined => list.find((item) => nameOf(item).some((name) => plain(name) === plain(wanted))) ?? list.find((item) => nameOf(item).some((name) => plain(name).startsWith(plain(wanted))))

export const COMMANDS: readonly TCommand[] = [
	{ names: ['ajuda', 'help'], usage: 'ajuda', summary: 'mostra esta lista', run: () => COMMANDS.map(({ usage, summary }) => `${usage.padEnd(NAME_COLUMN)} ${summary}`).join('\n') },
	{ names: ['ls', 'dir'], usage: 'ls [pasta]', summary: 'lista os arquivos', run: ([path = '.'], session) => describeList(locate(path, session)) },
	{ names: ['cd'], usage: 'cd [pasta]', summary: 'entra numa pasta (.. volta, ~ é o início)', run: ([path = '~'], session) => {
		const folder = locate(path, session)
		if (entryOf(folder)?.kind === 'file') throw new Error(`${path}: não é uma pasta`)
		return { folder }
	} },
	{ names: ['pwd'], usage: 'pwd', summary: 'mostra a pasta atual', run: (_words, session) => pathOf(entries(), session.folder) },
	{ names: ['cat', 'ler'], usage: 'cat <arquivo>', summary: 'mostra um texto', run: async ([path], session) => {
		const entry = locateFile(path, session)
		if (!isText(entry)) throw new Error(`${entry.name}: não é um texto; tente abrir`)
		return ((await readText(entry.id)) ?? '').replace(/\n$/, '')
	} },
	{ names: ['echo'], usage: 'echo texto > arquivo', summary: 'escreve; >> acrescenta no fim', run: (words) => words.join(' ') },
	{ names: ['mkdir'], usage: 'mkdir <pasta>', summary: 'cria uma pasta', run: ([path], session) => {
		if (path === undefined) throw new Error('Diga o nome da pasta')
		const [folder, name] = splitPath(path, session)
		return `Criada ${pathOf(entries(), createFolder(folder, name).id)}`
	} },
	{ names: ['touch'], usage: 'touch <arquivo>', summary: 'cria um texto vazio', run: async ([path], session) => {
		if (path === undefined) throw new Error('Diga o nome do arquivo')
		if (resolvePath(entries(), session.folder, path) !== undefined) return ''
		const [folder, name] = splitPath(path, session)
		await createFile(folder, name, '')
		return ''
	} },
	{ names: ['cp'], usage: 'cp <origem> <pasta>', summary: 'copia para uma pasta', run: async ([from, to], session) => {
		if (from === undefined || to === undefined) throw new Error('Use: cp <origem> <pasta>')
		const copy = await copyEntry(locate(from, session), locate(to, session))
		if (copy === undefined) throw new Error('Não deu para copiar')
		return `Copiado para ${pathOf(entries(), copy.id)}`
	} },
	{ names: ['mv'], usage: 'mv <origem> <destino>', summary: 'move ou renomeia', run: ([from, to], session) => {
		if (from === undefined || to === undefined) throw new Error('Use: mv <origem> <destino>')
		const id = locate(from, session)
		const target = resolvePath(entries(), session.folder, to)
		if (target === ROOT || entryOf(target ?? '')?.kind === 'folder') {
			if (moveEntries([id], target!) === 0) throw new Error('Não deu para mover')
		} else if (target !== undefined) throw new Error(`${to}: já existe`)
		else if (!renameEntry(id, to)) throw new Error('Não deu para renomear')
		return ''
	} },
	{ names: ['rm'], usage: 'rm <arquivo>', summary: 'manda para a lixeira', run: (paths, session) => {
		if (paths.length === 0) throw new Error('Diga o que apagar')
		const count = trashEntries(paths.map((path) => locate(path, session)))
		if (count === 0) throw new Error('Nada foi apagado')
		return `${count} na lixeira`
	} },
	{ names: ['achar', 'find'], usage: 'achar <nome>', summary: 'procura em todas as pastas', run: (words) => searchEntries(entries(), words.join(' ')).map((entry) => pathOf(entries(), entry.id)).join('\n') || 'Nada encontrado' },
	{ names: ['abrir', 'open'], usage: 'abrir <arquivo ou app>', summary: 'abre um arquivo, pasta ou aplicativo', run: (words, session) => {
		const wanted = words.join(' ')
		if (wanted === '') throw new Error('Diga o que abrir')
		const entry = resolvePath(entries(), session.folder, wanted)
		if (entry !== undefined && entry !== ROOT) {
			openEntry(entry)
			return ''
		}
		const app = found(appList(), ({ id, title }) => [title, id], wanted)
		if (app === undefined) throw new Error(`${wanted}: não achei arquivo nem aplicativo`)
		openAppById(app.id)
		return `Abrindo ${app.title}`
	} },
	{ names: ['apps'], usage: 'apps', summary: 'lista os aplicativos', run: () => appList().map((app) => app.title).join(', ') },
	{ names: ['tema'], usage: 'tema [nome]', summary: 'troca o tema; sem nome, lista todos', run: (words) => {
		if (words.length === 0) return styleInfos.map((style) => style.label).join(', ')
		const style = found(styleInfos, ({ id, label }) => [label, id], words.join(' '))
		if (style === undefined) throw new Error(`${words.join(' ')}: tema desconhecido`)
		selectStyle(style.id)
		return `Tema ${style.label}`
	} },
	{ names: ['modo'], usage: 'modo claro|escuro', summary: 'troca o modo', run: ([mode = '']) => {
		if (!['claro', 'escuro'].includes(mode)) throw new Error('Use: modo claro ou modo escuro')
		setMode(mode === 'claro' ? 'light' : 'dark')
		return `Modo ${mode}`
	} },
	{ names: ['calc'], usage: 'calc 0,1 + 0,2', summary: 'faz uma conta exata', run: (words) => formatResult(evaluate(words.join(' '))) },
	{ names: ['data', 'date'], usage: 'data', summary: 'mostra o dia e a hora', run: () => new Date().toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'medium' }) },
	{ names: ['quem', 'whoami'], usage: 'quem', summary: 'mostra quem está usando', run: () => account().name },
	{ names: ['sobre', 'neofetch'], usage: 'sobre', summary: 'resumo da mesa', run: (_words, session) => describeSystem(session) },
	{ names: ['historico', 'history'], usage: 'historico', summary: 'comandos já digitados', run: (_words, session) => session.history.map((line, index) => `${String(index + 1).padStart(3)}  ${line}`).join('\n') },
	{ names: ['limpar', 'clear', 'cls'], usage: 'limpar', summary: 'limpa a tela', run: () => ({ clear: true }) },
	...([['bloquear', 'trava a tela', lockScreen], ['sair', 'volta para a tela de entrada', signOut], ['suspender', 'apaga a tela', suspend], ['reiniciar', 'reinicia a mesa', restart], ['desligar', 'desliga a mesa', shutDown]] as const).map(([name, summary, run]): TCommand => ({ names: [name], usage: name, summary, run: () => {
		run()
		return ''
	} })),
]

const commandNamed = (name: string): TCommand | undefined => COMMANDS.find((command) => command.names.includes(plain(name)))

export async function runCommand(text: string, session: TTerminalSession): Promise<TCommandResult> {
	const line = parseCommand(text)
	if (line === undefined) return {}
	const command = commandNamed(line.name)
	if (command === undefined) throw new Error(`${line.name}: comando desconhecido. Digite ajuda.`)
	const answer = await command.run(line.words, session)
	const result = typeof answer === 'string' ? { output: answer } : answer
	if (line.target === undefined) return result
	await writeTo(line.target.path, result.output ?? '', line.target.append, session)
	return { ...result, output: undefined }
}

const sharedStart = (names: readonly string[]): string => names.reduce((shared, name) => {
	let length = 0
	while (length < shared.length && plain(shared[length]) === plain(name[length] ?? '')) length += 1
	return shared.slice(0, length)
})

export function completeCommand(text: string, folder: string): string {
	const [, before, typed] = /^(.*?)(\S*)$/s.exec(text) ?? ['', '', text]
	const slash = typed.lastIndexOf('/')
	const parent = slash === -1 ? folder : resolvePath(entries(), folder, typed.slice(0, slash) || '/')
	const options = before.trim() === '' ? COMMANDS.map((command) => command.names[0]) : parent === undefined || parent === TRASH || isTrashed(entries(), parent) ? [] : childrenOf(entries(), parent).map((entry) => (entry.kind === 'folder' ? `${entry.name}/` : entry.name))
	const matches = options.filter((option) => plain(option).startsWith(plain(typed.slice(slash + 1))))
	if (matches.length === 0) return text
	const completed = `${typed.slice(0, slash + 1)}${sharedStart(matches)}`
	const finished = matches.length === 1 && !completed.endsWith('/')
	return `${before}${completed.includes(' ') && matches.length === 1 ? `"${completed}"` : completed}${finished ? ' ' : ''}`
}
