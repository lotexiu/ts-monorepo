export type TEntry = {
	readonly id: string
	readonly name: string
	readonly parent: string
	readonly kind: 'folder' | 'file'
	readonly type: string
	readonly size: number
	readonly modified: number
	readonly sample?: string
	readonly trashedFrom?: string
}

export type TSortKey = 'name' | 'modified' | 'size'
