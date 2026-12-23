import type { PageServerLoad } from './$types';
import { publicImageUrl } from '$lib/server/storage';
import { listEvents, listEventImages } from '$lib/server/db';
import { pickEventPicture } from '$lib/shuffle';

const LOGO_KEY = 'logo/LogoNoBorder.png';
const HERO_BACKGROUND_KEY = 'Lukas/HomeBackground.jpg';

type HomeEventPicture = {
	id: number;
	name: string;
	date: string | null;
	location: string | null;
	imageUrl: string;
};

export const load: PageServerLoad = async ({ platform }) => {
	const baseUrl = platform?.env?.R2_PUBLIC_URL;
	const logoUrl = publicImageUrl(LOGO_KEY, baseUrl);
	const heroBackgroundUrl = publicImageUrl(HERO_BACKGROUND_KEY, baseUrl);

	const db = platform?.env?.DB;
	if (!db) return { logoUrl, heroBackgroundUrl, eventPicture: null };

	let events: Awaited<ReturnType<typeof listEvents>> = [];
	try {
		events = await listEvents(db);
	} catch (err) {
		console.error('Could not load events for homepage:', err);
		return { logoUrl, heroBackgroundUrl, eventPicture: null };
	}

	// For each event, load all its images so one can be picked at random.
	// Events without images are skipped because there is nothing to show.
	const eventsWithImages = await Promise.all(
		events.map(async (event) => {
			let images: Awaited<ReturnType<typeof listEventImages>> = [];
			try {
				images = await listEventImages(db, event.id);
			} catch (err) {
				console.error(`Could not load images for event ${event.id}:`, err);
			}
			return { ...event, images };
		})
	);

	// One picture at a time: pick a single random event picture to show.
	const picked = pickEventPicture(eventsWithImages);

	const eventPicture: HomeEventPicture | null = picked
		? {
				id: picked.event.id,
				name: picked.event.name,
				date: picked.event.event_date,
				location: picked.event.location,
				imageUrl: publicImageUrl(picked.image.r2_key, baseUrl)
			}
		: null;

	return { logoUrl, heroBackgroundUrl, eventPicture };
};
