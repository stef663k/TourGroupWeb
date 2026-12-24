import type { PageServerLoad } from './$types';
import { publicImageUrl } from '$lib/server/storage';
import { listEvents, listEventImages, listArtists } from '$lib/server/db';
import { buildEventPictureCycle } from '$lib/shuffle';

const LOGO_KEY = 'logo/LogoNoBorder.png';
const HERO_BACKGROUND_KEY = 'Lukas/HomeBackground.jpg';

/** Only event-owned images are valid event pictures. */
function isEventImageKey(r2Key: string): boolean {
	return r2Key.startsWith('events/') || r2Key.startsWith('eventModal/');
}

export const load: PageServerLoad = async ({ platform }) => {
	const baseUrl = platform?.env?.R2_PUBLIC_URL;
	const logoUrl = publicImageUrl(LOGO_KEY, baseUrl);
	const heroBackgroundUrl = publicImageUrl(HERO_BACKGROUND_KEY, baseUrl);

	const db = platform?.env?.DB;
	if (!db) return { logoUrl, heroBackgroundUrl, cycle: [], artists: [] };

	let artists: Awaited<ReturnType<typeof listArtists>> = [];
	try {
		artists = await listArtists(db);
	} catch (err) {
		console.error('Could not load artists for homepage:', err);
	}

	let events: Awaited<ReturnType<typeof listEvents>> = [];
	try {
		events = await listEvents(db);
	} catch (err) {
		console.error('Could not load events for homepage:', err);
		return { logoUrl, heroBackgroundUrl, cycle: [], artists: [] };
	}

	// Enrich each event with its artist name and images.
	const eventsWithImages = await Promise.all(
		events.map(async (event) => {
			let images: Awaited<ReturnType<typeof listEventImages>> = [];
			try {
				images = await listEventImages(db, event.id);
			} catch (err) {
				console.error(`Could not load images for event ${event.id}:`, err);
			}
			const artist = artists.find((a) => a.id === event.artist_id) ?? null;
			return {
				...event,
				artistName: artist?.name ?? null,
				images: images
					.filter((img) => isEventImageKey(img.r2_key ?? ''))
					.map((img) => ({
						id: img.id,
						caption: img.caption,
						alt: img.alt,
						isCover: img.is_cover === 1,
						url: publicImageUrl(img.r2_key, baseUrl)
					}))
			};
		})
	);

	// The shuffle never uses cover photos.
	const eventsWithShufflePictures = eventsWithImages
		.map((event) => ({
			...event,
			images: event.images.filter((image) => !image.isCover)
		}))
		.filter((event) => event.images.length > 0);

	// Built on the server so SSR and hydration start on the same picture.
	const cycle = buildEventPictureCycle(eventsWithShufflePictures);

	return {
		logoUrl,
		heroBackgroundUrl,
		cycle,
		artists: artists.map((a) => ({ id: a.id, name: a.name }))
	};
};
