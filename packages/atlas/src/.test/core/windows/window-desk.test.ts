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
	it('esquece a área e o encaixe da janela fechada', () => {
		const { desk } = context
		desk.place('first', 'left')
		desk.manager.close('first')
		expect(desk.assignments().has('first')).toBe(false)
		expect(desk.snapped().size).toBe(0)
	})
})

describe('encaixe', () => {
	it('encaixa, troca de zona e volta ao retângulo original', () => {
		const { desk, rectOf } = context
		desk.placeByArrow('first', 'ArrowLeft')
		expect(rectOf('first')).toEqual({ x: 0, y: 0, width: 500, height: 600 })
		desk.placeByArrow('first', 'ArrowUp')
		expect(rectOf('first')).toEqual({ x: 0, y: 0, width: 500, height: 300 })
		desk.placeByArrow('first', 'ArrowDown')
		desk.placeByArrow('first', 'ArrowRight')
		expect(rectOf('first')).toEqual(home)
		expect(desk.placementOf('first')).toBeUndefined()
	})
	it('acompanha a mudança da área de trabalho', () => {
		const { desk, area, rectOf } = context
		desk.place('first', 'right')
		area.set({ x: 50, y: 0, width: 800, height: 500 })
		expect(rectOf('first')).toEqual({ x: 450, y: 0, width: 400, height: 500 })
		area.set({ x: 0, y: 0, width: 1200, height: 700 })
		expect(rectOf('first')).toEqual({ x: 600, y: 0, width: 600, height: 700 })
	})
	it('maximizar a partir do encaixe restaura para o retângulo original', () => {
		const { desk, rectOf } = context
		desk.place('first', 'left')
		desk.place('first', 'maximize')
		expect(rectOf('first').width).toBe(1000)
		desk.restorePlace('first')
		expect(rectOf('first')).toEqual(home)
	})
	it('puxar a janela encaixada devolve o tamanho e mantém o ponteiro na mesma proporção da barra', () => {
		const { desk, rectOf } = context
		desk.place('first', 'left')
		desk.pullOut('first', { x: 250, y: 12 }, { x: 400, y: 112 })
		expect(rectOf('first')).toEqual({ x: 200, y: 100, width: 400, height: 300 })
		desk.manager.get('first')!.frame.pointerMove({ x: 420, y: 122 })
		expect(rectOf('first')).toEqual({ x: 220, y: 110, width: 400, height: 300 })
	})
	it('puxar uma maximizada também', () => {
		const { desk, rectOf } = context
		desk.place('first', 'maximize')
		desk.pullOut('first', { x: 500, y: 12 }, { x: 500, y: 60 })
		expect(rectOf('first')).toEqual({ x: 300, y: 48, width: 400, height: 300 })
	})
})

describe('organizar', () => {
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
		desk.place('first', 'left')
		desk.manager.get('second')!.frame.maximize()
		desk.moveToWorkspace('second', '2')
		desk.manager.get('third')!.frame.minimize()
		const saved = JSON.parse(JSON.stringify(desk.snapshot()))
		const other = createDesk()
		other.desk.reopen(saved, (id) => ({ data: id }))
		expect(JSON.parse(JSON.stringify(other.desk.snapshot()))).toEqual(saved)
		other.desk.restorePlace('first')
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
