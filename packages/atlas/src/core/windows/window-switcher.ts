import { computed, signal } from '@lotexiu/typescript'
import type { WindowDesk } from './window-desk'

type TSwitching = { readonly ids: readonly string[]; readonly index: number }

export class WindowSwitcher<Data> {
	readonly #desk: WindowDesk<Data>
	readonly #switching = signal<TSwitching | undefined>(undefined)
	readonly open = computed(() => this.#switching() !== undefined)
	readonly chosenId = computed(() => {
		const switching = this.#switching()
		return switching?.ids[switching.index]
	})
	readonly windows = computed(() => {
		const open = this.#desk.manager.windows()
		return (this.#switching()?.ids ?? []).flatMap((id) => open.filter((managed) => managed.id === id))
	})

	constructor(desk: WindowDesk<Data>) {
		this.#desk = desk
	}

	advance(direction: 1 | -1): void {
		const { ids, index } = this.#switching() ?? this.#begin(direction)
		if (ids.length > 0) this.#switching.set({ ids, index: (index + direction + ids.length) % ids.length })
	}

	finish(): string | undefined {
		const id = this.chosenId()
		this.cancel()
		return id
	}

	cancel(): void {
		this.#switching.set(undefined)
	}

	#begin(direction: 1 | -1): TSwitching {
		const ids = this.#desk.recent().map((managed) => managed.id)
		return { ids, index: this.#desk.active() === undefined && direction === 1 ? -1 : 0 }
	}
}
