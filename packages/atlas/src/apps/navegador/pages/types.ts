export type TPageProps = {
	readonly address: string
	readonly query: string
	readonly go: (address: string) => void
}
