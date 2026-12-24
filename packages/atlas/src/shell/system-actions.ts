import { backdropSound } from '../audio/backdrop-sound'
import { windowDesk } from '../core/desk'
import { doNotDisturb } from '../core/notifications'
import { soundsEnabled } from '../core/sounds'
import { clearTrash } from '../apps/arquivos/state'
import { keepAwake, rest } from '../system/idle'
import { lockScreen } from '../system/phase'
import { restart, shutDown, signOut, suspend } from '../system/power'
import { nightLight } from '../system/screen'
import { takeScreenshot } from '../system/screenshot'
import { toggleMode } from '../themes/engine'
import { openSettings } from './actions'
import { overviewDialog } from './overview'

export type TSystemAction = { readonly id: string; readonly title: string; readonly words: string; readonly icon: string; readonly run: () => void }

export const POWER_ACTIONS: readonly TSystemAction[] = [
	{ id: 'lock', title: 'Bloquear', words: 'tela cadeado', icon: 'Lock', run: lockScreen },
	{ id: 'sign-out', title: 'Sair', words: 'encerrar sessão logout trocar conta', icon: 'LogOut', run: signOut },
	{ id: 'suspend', title: 'Suspender', words: 'dormir hibernar', icon: 'Moon', run: suspend },
	{ id: 'restart', title: 'Reiniciar', words: 'reboot', icon: 'RotateCw', run: restart },
	{ id: 'shut-down', title: 'Desligar', words: 'pc computador energia', icon: 'Power', run: shutDown },
]

export const SYSTEM_ACTIONS: readonly TSystemAction[] = [
	...POWER_ACTIONS,
	{ id: 'mode', title: 'Alternar claro e escuro', words: 'modo tema', icon: 'Sun', run: toggleMode },
	{ id: 'night', title: 'Luz noturna', words: 'tela quente filtro azul', icon: 'Sunrise', run: () => nightLight.set(!nightLight()) },
	{ id: 'silence', title: 'Não perturbe', words: 'silenciar notificações', icon: 'BellOff', run: () => doNotDisturb.set(!doNotDisturb()) },
	{ id: 'sounds', title: 'Sons do sistema', words: 'som volume mudo', icon: 'Volume2', run: () => soundsEnabled.set(!soundsEnabled()) },
	{ id: 'backdrop-sound', title: 'Som do fundo animado', words: 'som volume mudo papel de parede relógio chuva ambiente', icon: 'Music', run: () => backdropSound.set(!backdropSound()) },
	{ id: 'awake', title: 'Manter a tela acesa', words: 'café descanso acordado', icon: 'Coffee', run: () => keepAwake.set(!keepAwake()) },
	{ id: 'rest', title: 'Descanso de tela', words: 'protetor screensaver', icon: 'Monitor', run: rest },
	{ id: 'screenshot', title: 'Capturar a tela', words: 'print foto screenshot', icon: 'ScanLine', run: () => void takeScreenshot() },
	{ id: 'overview', title: 'Visão geral das janelas', words: 'áreas todas', icon: 'GalleryVerticalEnd', run: () => overviewDialog.show() },
	{ id: 'desktop', title: 'Mostrar a área de trabalho', words: 'minimizar tudo', icon: 'Monitor', run: () => windowDesk.toggleDesktop() },
	{ id: 'tile', title: 'Janelas lado a lado', words: 'organizar mosaico', icon: 'LayoutGrid', run: () => windowDesk.arrange('tile') },
	{ id: 'cascade', title: 'Janelas em cascata', words: 'organizar', icon: 'SquareStack', run: () => windowDesk.arrange('cascade') },
	{ id: 'backdrop', title: 'Fundo animado: quadros por segundo', words: 'fps limite desempenho resolução animação papel de parede', icon: 'Activity', run: () => openSettings('backdrop') },
	{ id: 'reset', title: 'Restaurar configuração de fábrica', words: 'resetar limpar apagar tudo padrão recomeçar', icon: 'RotateCcw', run: () => openSettings('reset') },
	{ id: 'trash', title: 'Esvaziar a lixeira', words: 'apagar arquivos limpar', icon: 'Trash2', run: clearTrash },
]
