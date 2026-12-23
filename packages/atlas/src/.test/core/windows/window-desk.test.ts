import { signal, WindowManager } from '@lotexiu/typescript'
import { beforeEach, describe, expect, it } from 'vitest'
import { WindowDesk } from '../../../core/windows/window-desk'
import { WindowSwitcher } from '../../../core/windows/window-switcher'

const home = { x: 100, y: 80, width: 400, height: 300 }

function createDesk() {
	const area = signal({ x: 0, y: 0, width: 1000, height: 600 })
	const desk = new WindowDesk<string>(new WindowManager<string>({ bounds: area }), ['1', '2'])
	const open = (id: string) => desk.open(id, { rect: home, data: id })
	const rectOf = (id: string) => desk.manager.get(id)!.frame.frame()
	return { area, desk, open, rectOf }
}

let context: ReturnType<typeof createDesk>
beforeEach(() => {
	context = createDesk()
	context.open('first')
	context.open('second')
})

describe('áreas', () => {
	it('a janela ativa é a da área atual, mesmo com outra na frente em outra área', () => {
		const { desk } = context
		desk.moveToWorkspace('second', '2')
		expect(desk.active()?.id).toBe('first')
		desk.manager.focus('second')
		expect(desk.active()?.id).toBe('first')
	})
	it('focar uma janela de outra área leva até ela', () => {
		const { desk } = context
		desk.moveToWorkspace('first', '2')
		desk.focus('first')
		expect(desk.workspace()).toBe('2')
		expect(desk.active()?.id).toBe('first')
	})
	it('esquece a área da janela fechada', () => {
		const { desk } = context
		desk.manager.close('first')
		expect(desk.assignments().has('first')).toBe(false)
	})
})

describe('barra de tarefas', () => {
	const order = (desk: WindowDesk<string>) => desk.tasksHere().map((managed) => managed.id)
	it('segue a ordem de abertura e não muda ao focar', () => {
		const { desk, open } = context
		open('another')
		desk.focus('first')
		expect(order(desk)).toEqual(['first', 'second', 'another'])
	})
	it('reordena só a área atual, sem mexer nas outras', () => {
		const { desk, open } = context
		open('third')
		open('fourth')
		desk.moveToWorkspace('second', '2')
		desk.moveTask('fourth', 0)
		expect(order(desk)).toEqual(['fourth', 'first', 'third'])
		expect(desk.taskOrder()).toEqual(['fourth', 'second', 'first', 'third'])
	})
	it('a ordem volta com a sessão, sem as que não abriram, e serve ao lado a lado', () => {
		const { desk, open, rectOf } = context
		open('third')
		desk.moveTask('third', 0)
		desk.arrange('tile')
		expect(rectOf('third')).toMatchObject({ x: 0, y: 0 })
		const other = createDesk()
		other.desk.reopen(desk.snapshot(), (id) => (id === 'first' ? undefined : { data: id }))
		expect(order(other.desk)).toEqual(['third', 'second'])
	})
})

describe('organizar', () => {
	it('desfaz encaixe e maximizada antes de organizar', () => {
		const { desk, rectOf } = context
		const { frame } = desk.manager.get('first')!
		frame.place('right')
		frame.maximize()
		desk.arrange('tile')
		expect(frame.placement()).toBeUndefined()
		expect(rectOf('first')).toEqual({ x: 0, y: 0, width: 500, height: 600 })
	})
	it('cascata depois de lado a lado não guarda o tamanho do mosaico', () => {
		const { desk, open, rectOf } = context
		open('third')
		desk.arrange('tile')
		desk.arrange('cascade')
		for (const id of ['first', 'second', 'third']) expect(rectOf(id)).toMatchObject({ width: 600, height: 360 })
	})
	it('lado a lado não mexe em minimizadas nem nas outras áreas', () => {
		const { desk, open, rectOf } = context
		open('third')
		open('fourth')
		desk.moveToWorkspace('third', '2')
		desk.manager.get('fourth')!.frame.minimize()
		desk.arrange('tile')
		expect(rectOf('first')).toEqual({ x: 0, y: 0, width: 500, height: 600 })
		expect(rectOf('second')).toEqual({ x: 500, y: 0, width: 500, height: 600 })
		expect(rectOf('third')).toEqual(home)
		expect(desk.manager.get('fourth')!.frame.state()).toBe('minimized')
	})
	it('fechar as outras fica na área da janela', () => {
		const { desk, open } = context
		open('third')
		desk.moveToWorkspace('third', '2')
		desk.closeOthers('first')
		expect(desk.manager.windows().map((managed) => managed.id).sort()).toEqual(['first', 'third'])
	})
})

describe('sessão', () => {
	it('reabre com ordem, área, estado, encaixe e retângulo de volta', () => {
		const { desk, open } = context
		open('third')
		desk.manager.get('first')!.frame.place('left')
		desk.manager.get('second')!.frame.maximize()
		desk.moveToWorkspace('second', '2')
		desk.manager.get('third')!.frame.minimize()
		const saved = JSON.parse(JSON.stringify(desk.snapshot()))
		const other = createDesk()
		other.desk.reopen(saved, (id) => ({ data: id }))
		expect(JSON.parse(JSON.stringify(other.desk.snapshot()))).toEqual(saved)
		other.desk.manager.get('first')!.frame.restore()
		expect(other.rectOf('first')).toEqual(home)
	})
	it('ignora janelas desconhecidas e áreas que não existem mais', () => {
		const { desk } = createDesk()
		desk.reopen({ workspace: '9', windows: [{ id: 'gone', rect: home, state: 'normal', workspace: '1' }, { id: 'kept', rect: home, state: 'normal', workspace: '9' }] }, (id) => (id === 'gone' ? undefined : { data: id }))
		expect(desk.manager.windows().map((managed) => managed.id)).toEqual(['kept'])
		expect(desk.workspace()).toBe('1')
	})
})

describe('alternador', () => {
	it('começa na penúltima usada, dá a volta e termina na escolhida', () => {
		const { desk, open } = context
		open('third')
		const switcher = new WindowSwitcher(desk)
		switcher.advance(1)
		expect(switcher.chosenId()).toBe('second')
		switcher.advance(1)
		switcher.advance(1)
		expect(switcher.chosenId()).toBe('third')
		switcher.advance(-1)
		expect(switcher.finish()).toBe('first')
		expect(switcher.open()).toBe(false)
	})
	it('com tudo minimizado começa na primeira', () => {
		const { desk } = context
		desk.toggleDesktop()
		const switcher = new WindowSwitcher(desk)
		switcher.advance(1)
		expect(switcher.chosenId()).toBe('second')
	})
	it('sem janelas não abre', () => {
		const switcher = new WindowSwitcher(createDesk().desk)
		switcher.advance(1)
		expect(switcher.open()).toBe(false)
	})
})
