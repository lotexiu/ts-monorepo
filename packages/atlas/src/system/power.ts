import { computed, signal } from '@lotexiu/typescript'
import { closeContextMenu } from '../core/context-menu'
import { desk } from '../core/desk'
import { playTune } from '../core/sounds'
import { reopenWindows } from '../shell/session'
import { enterPhase, systemPhase } from './phase'

const STOPPING_MILLISECONDS = 1600
const STARTING_MILLISECONDS = 2200

const restarting = signal(false)
let timer: ReturnType<typeof setTimeout> | undefined

export const powerMessage = computed(() => {
	if (systemPhase() === 'starting') return 'Iniciando'
	return restarting() ? 'Reiniciando' : 'Desligando'
})

function schedule(milliseconds: number, run: () => void): void {
	clearTimeout(timer)
	timer = setTimeout(run, milliseconds)
}

function closeEverything(): void {
	closeContextMenu()
	if (!reopenWindows()) [...desk.windows()].forEach((managed) => desk.close(managed.id))
}

function stop(restart: boolean): void {
	restarting.set(restart)
	closeEverything()
	playTune([784, 587, 392], 'melodia de saída')
	enterPhase('stopping')
	schedule(STOPPING_MILLISECONDS, () => (restart ? powerOn() : enterPhase('off')))
}

export function shutDown(): void {
	stop(false)
}

export function restart(): void {
	stop(true)
}

export function powerOn(): void {
	enterPhase('starting')
	schedule(STARTING_MILLISECONDS, () => enterPhase('login'))
}

export function suspend(): void {
	closeContextMenu()
	enterPhase('suspended')
}

export function wake(): void {
	if (systemPhase() === 'suspended') enterPhase('locked')
	if (systemPhase() === 'off') powerOn()
}

export function signOut(): void {
	closeEverything()
	enterPhase('login')
}
