export async function readImage(file: Blob): Promise<ImageBitmap | undefined> {
	try {
		return await createImageBitmap(file)
	} catch {
		return readVectorImage(file)
	}
}

async function readVectorImage(file: Blob): Promise<ImageBitmap | undefined> {
	const address = URL.createObjectURL(file)
	try {
		const image = new Image()
		image.src = address
		await image.decode()
		return await createImageBitmap(image)
	} catch {
		return undefined
	} finally {
		URL.revokeObjectURL(address)
	}
}

export function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | undefined> {
	return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? undefined), type, quality))
}
