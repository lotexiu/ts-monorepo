const WALLPAPER_SELECTOR = '.desk-background, .desk-background *'
const EMPTY_DESK_SELECTOR = '.desk, .desk-surface'
const MAIN_BUTTON = 0

export const isOverWallpaper = (event: PointerEvent): boolean => event.target instanceof Element && (event.target.matches(EMPTY_DESK_SELECTOR) || event.target.matches(WALLPAPER_SELECTOR))

export const reachesWallpaper = (event: PointerEvent): boolean => isOverWallpaper(event) && (event.type !== 'pointerdown' || event.button === MAIN_BUTTON)
