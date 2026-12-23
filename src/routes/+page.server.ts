import type { PageServerLoad } from './$types';
import { publicImageUrl } from '$lib/server/storage';
import { listEvents, listEventImages } from '$lib/server/db';
import { pickEventPictures } from '$lib/shuffle';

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
	if (!db) return { logoUrl, heroBackgroundUrl, eventPictures: [] };

	let events: Awaited<ReturnType<typeof listEvents>> = [];
	try {
		events = await listEvents(db);
	} catch (err) {
		console.error('Could not load events for homepage:', err);
		return { logoUrl, heroBackgroundUrl, eventPictures: [] };
	}

	// For each event, load all its images and pick one at random. Events
	// without images are skipped because there is nothing to show.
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

	const picked = pickEventPictures(eventsWithImages);

	const eventPictures: HomeEventPicture[] = picked.map(({ event, image }) => ({
		id: event.id,
		name: event.name,
		date: event.event_date,
		location: event.location,
		imageUrl: publicImageUrl(image.r2_key, baseUrl)
	}));

	return { logoUrl, heroBackgroundUrl, eventPictures };
};
