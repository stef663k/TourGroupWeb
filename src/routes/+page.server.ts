import type { PageServerLoad } from './$types';
import { publicImageUrl } from '$lib/server/storage';
import { listEvents, listEventImages, listArtists } from '$lib/server/db';
import { buildEventPictureCycle } from '$lib/shuffle';

const LOGO_KEY = 'logo/LogoNoBorder.png';
const HERO_BACKGROUND_KEY = 'Lukas/HomeBackground.jpg';

/**
 * Only event-owned images are valid event pictures. Artist profile pictures
 * live under `Artist/` and must never be shown as an event picture, even if an
 * event_images row somehow points at one.
 */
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

	// Each event is enriched with its artist name and images so the card can
	// show a random picture and open the same EventModal as the events page.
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

	// The homepage rotation only uses the extra photos uploaded inside the event
	// modal. The cover photo is the one uploaded when the event was created and
	// is already shown on the event card, so it must never enter the shuffle.
	const eventsWithShufflePictures = eventsWithImages
		.map((event) => ({
			...event,
			images: event.images.filter((image) => !image.isCover)
		}))
		// Events whose only picture is the cover photo have nothing left to show.
		.filter((event) => event.images.length > 0);

	// Build the rotation cycle on the server so server rendering and client
	// hydration start on the same picture. The cycle pairs each event with one
	// random image of its own and shuffles the order, so the homepage walks
	// through every event before repeating.
	const cycle = buildEventPictureCycle(eventsWithShufflePictures);

	return {
		logoUrl,
		heroBackgroundUrl,
		cycle,
		artists: artists.map((a) => ({ id: a.id, name: a.name }))
	};
};
