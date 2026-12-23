const HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com']
const SHORT_HOST = 'youtu.be'
const PLAYER = 'https://www.youtube-nocookie.com/embed/'
const VIDEO_ID = /^[\w-]{11}$/
const PLAYLIST_ID = /^[\w-]+$/
const VIDEO_PATHS = ['shorts', 'embed', 'live']

export const isYouTube = (url: URL) => url.hostname === SHORT_HOST || HOSTS.includes(url.hostname)

export function youTubePlayer(url: URL): string | null {
	if (!isYouTube(url)) return null
	const [first, second] = url.pathname.split('/').filter(Boolean)
	const video = url.hostname === SHORT_HOST ? first : VIDEO_PATHS.includes(first) ? second : url.searchParams.get('v')
	if (video && VIDEO_ID.test(video)) return `${PLAYER}${video}`
	const playlist = url.searchParams.get('list')
	return playlist && PLAYLIST_ID.test(playlist) ? `${PLAYER}videoseries?list=${playlist}` : null
}
