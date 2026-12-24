import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { load } from './+page.server';

/**
 * Minimal in-memory D1-stub der understøtter de SQL-forespørgsler
 * homepage-loadet bruger (events, event_images og artists).
 */
function createFakeD1() {
	const events: {
		id: number;
		slug: string;
		name: string;
		event_date: string | null;
		location: string | null;
		description: string | null;
		details: string | null;
		link: string | null;
		link_label: string | null;
		artist_id: number | null;
		created_at: number;
	}[] = [];
	const images: {
		id: number;
		event_id: number;
		r2_key: string;
		caption: string | null;
		alt: string | null;
		content_type: string;
		sort_order: number;
		is_cover: number;
		created_at: number;
	}[] = [];
	const artists: {
		id: number;
		name: string;
		years: string | null;
		details: string | null;
		image_key: string | null;
		image_content_type: string | null;
		image_alt: string | null;
		sort_order: number;
		created_at: number;
	}[] = [];

	const prepare = (sql: string) => {
		let args: unknown[] = [];
		const q = sql.replace(/\s+/g, ' ').trim();

		const statement = {
			bind(...values: unknown[]) {
				args = values;
				return statement;
			},
			async all<T>() {
				if (
					q.startsWith(
						'SELECT id, slug, name, event_date, location, description, details, link, link_label, artist_id, created_at FROM events ORDER BY'
					)
				) {
					const sorted = [...events].sort((a, b) => {
						const aNull = a.event_date === null ? 1 : 0;
						const bNull = b.event_date === null ? 1 : 0;
						if (aNull !== bNull) return aNull - bNull;
						if (a.event_date !== b.event_date) {
							return (b.event_date ?? '').localeCompare(a.event_date ?? '');
						}
						return b.id - a.id;
					});
					return { results: sorted as T[], success: true };
				}
				if (
					q.startsWith(
						'SELECT id, event_id, r2_key, caption, alt, content_type, sort_order, is_cover, created_at FROM event_images WHERE event_id'
					)
				) {
					const [eventId] = args as [number];
					const rows = images
						.filter((i) => i.event_id === eventId)
						.sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
					return { results: rows as T[], success: true };
				}
				if (
					q.startsWith(
						'SELECT id, name, years, details, image_key, image_content_type, image_alt, sort_order, created_at FROM artists ORDER BY sort_order'
					)
				) {
					return { results: artists as T[], success: true };
				}
				throw new Error(`Unsupported SQL: ${q}`);
			}
		};
		return statement;
	};

	return {
		prepare,
		_events: events,
		_images: images,
		_artists: artists,
		_seedEvent: (row: {
			id: number;
			slug: string;
			name: string;
			event_date?: string | null;
			location?: string | null;
		}) => {
			events.push({
				id: row.id,
				slug: row.slug,
				name: row.name,
				event_date: row.event_date ?? null,
				location: row.location ?? null,
				description: null,
				details: null,
				link: null,
				link_label: null,
				artist_id: null,
				created_at: 0
			});
		},
		_seedImage: (row: { id: number; event_id: number; r2_key: string; is_cover?: boolean }) => {
			images.push({
				id: row.id,
				event_id: row.event_id,
				r2_key: row.r2_key,
				caption: null,
				alt: null,
				content_type: 'image/jpeg',
				sort_order: 0,
				is_cover: row.is_cover ? 1 : 0,
				created_at: 0
			});
		},
		_seedArtist: (row: { id: number; name: string }) => {
			artists.push({
				id: row.id,
				name: row.name,
				years: null,
				details: null,
				image_key: null,
				image_content_type: null,
				image_alt: null,
				sort_order: 0,
				created_at: 0
			});
		}
	};
}

function makePlatform(db: unknown, r2PublicUrl?: string) {
	return { env: { DB: db, R2_PUBLIC_URL: r2PublicUrl } } as App.Platform;
}

type HomeEvent = {
	id: number;
	name: string;
	event_date: string | null;
	location: string | null;
	details: string | null;
	link: string | null;
	link_label: string | null;
	artist_id: number | null;
	artistName: string | null;
	images: {
		id: number;
		caption: string | null;
		alt: string | null;
		url: string;
		isCover: boolean;
	}[];
};

type LoadResult = {
	logoUrl: string;
	heroBackgroundUrl: string;
	cycle: { event: HomeEvent; image: HomeEvent['images'][number] }[];
	artists: { id: number; name: string }[];
};

async function runLoad(platform: unknown): Promise<LoadResult> {
	return (await load({ platform } as never)) as unknown as LoadResult;
}

describe('home load', () => {
	let errorSpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		errorSpy.mockRestore();
	});

	it('returnerer logo-URL via /images-ruten som standard', async () => {
		const data = await runLoad(makePlatform(createFakeD1()));
		expect(data.logoUrl).toBe('/images/logo/LogoNoBorder.png');
	});

	it('bruger R2_PUBLIC_URL til logoet når den er sat', async () => {
		const data = await runLoad(makePlatform(createFakeD1(), 'https://cdn.example.com'));
		expect(data.logoUrl).toBe('https://cdn.example.com/logo/LogoNoBorder.png');
	});

	it('giver logo-URL også når platform mangler', async () => {
		const data = await runLoad(undefined);
		expect(data.logoUrl).toBe('/images/logo/LogoNoBorder.png');
	});

	it('returnerer hero-baggrund via /images-ruten som standard', async () => {
		const data = await runLoad(makePlatform(createFakeD1()));
		expect(data.heroBackgroundUrl).toBe('/images/Lukas/HomeBackground.jpg');
	});

	it('bruger R2_PUBLIC_URL til hero-baggrunden når den er sat', async () => {
		const data = await runLoad(makePlatform(createFakeD1(), 'https://cdn.example.com'));
		expect(data.heroBackgroundUrl).toBe('https://cdn.example.com/Lukas/HomeBackground.jpg');
	});

	it('giver hero-baggrund også når platform mangler', async () => {
		const data = await runLoad(undefined);
		expect(data.heroBackgroundUrl).toBe('/images/Lukas/HomeBackground.jpg');
	});

	it('returnerer en tom cyklus når databasen mangler', async () => {
		const data = await runLoad(undefined);
		expect(data.cycle).toEqual([]);
	});

	it('returnerer en tom cyklus når databasen fejler', async () => {
		const brokenDb = {
			prepare() {
				throw new Error('D1_ERROR: no such table: events');
			}
		};
		const data = await runLoad(makePlatform(brokenDb));
		expect(data.cycle).toEqual([]);
		expect(errorSpy).toHaveBeenCalled();
	});

	it('udelader events uden billeder fra cyklussen', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest' });
		db._seedEvent({ id: 2, slug: 'tom', name: 'Tom' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/fest/a.jpg' });

		const data = await runLoad(makePlatform(db));
		expect(data.cycle.map((entry) => entry.event.id)).toEqual([1]);
	});

	it('udelader events hvis billeder mangler en R2-nøgle', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest' });
		db._seedEvent({ id: 2, slug: 'tom', name: 'Tom' });
		db._seedImage({ id: 10, event_id: 1, r2_key: '' });
		db._seedImage({ id: 20, event_id: 2, r2_key: 'events/tom/a.jpg' });

		const data = await runLoad(makePlatform(db));
		expect(data.cycle.map((entry) => entry.event.id)).toEqual([2]);
	});

	it('udelader billeder der peger på en artist-profilbillede-nøgle', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest' });
		db._seedEvent({ id: 2, slug: 'tom', name: 'Tom' });
		// Event 1's billede peger ved en fejl på en artist-nøgle.
		db._seedImage({ id: 10, event_id: 1, r2_key: 'Artist/faustix/abc.jpg' });
		db._seedImage({ id: 20, event_id: 2, r2_key: 'events/tom/a.jpg' });

		const data = await runLoad(makePlatform(db));
		expect(data.cycle.map((entry) => entry.event.id)).toEqual([2]);
	});

	it('tillader eventModal-nøgler som event-billeder', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'eventModal/fest/abc.jpg' });

		const data = await runLoad(makePlatform(db));
		expect(data.cycle.map((entry) => entry.event.id)).toEqual([1]);
	});

	it('udelader cover-billedet fra cyklussen så det aldrig vises i shuffle', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/fest/cover.jpg', is_cover: true });
		db._seedImage({ id: 11, event_id: 1, r2_key: 'events/fest/extra.jpg' });

		const data = await runLoad(makePlatform(db, 'https://cdn.example.com'));
		expect(data.cycle).toHaveLength(1);
		expect(data.cycle[0].image.url).toBe('https://cdn.example.com/events/fest/extra.jpg');
		expect(data.cycle[0].image.isCover).toBe(false);
	});

	it('udelader events hvis eneste billede er cover-billedet', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest' });
		db._seedEvent({ id: 2, slug: 'fest2', name: 'Fest 2' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/fest/cover.jpg', is_cover: true });
		db._seedImage({ id: 20, event_id: 2, r2_key: 'events/fest2/cover.jpg', is_cover: true });
		db._seedImage({ id: 21, event_id: 2, r2_key: 'events/fest2/extra.jpg' });

		const data = await runLoad(makePlatform(db));
		expect(data.cycle.map((entry) => entry.event.id)).toEqual([2]);
	});

	it('fjerner cover-billedet helt fra eventets billedliste i cyklussen', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/fest/cover.jpg', is_cover: true });
		db._seedImage({ id: 11, event_id: 1, r2_key: 'events/fest/extra.jpg' });

		const data = await runLoad(makePlatform(db));
		expect(data.cycle[0].event.images.map((image) => image.id)).toEqual([11]);
	});

	it('parrer hvert event med ét af dets egne billeder', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/fest/a.jpg' });
		db._seedImage({ id: 11, event_id: 1, r2_key: 'events/fest/b.jpg' });

		const data = await runLoad(makePlatform(db, 'https://cdn.example.com'));
		expect(data.cycle).toHaveLength(1);
		expect(data.cycle[0].event.images).toContain(data.cycle[0].image);
		expect([
			'https://cdn.example.com/events/fest/a.jpg',
			'https://cdn.example.com/events/fest/b.jpg'
		]).toContain(data.cycle[0].image.url);
	});

	it('sender eventet med metadata så forsiden kan rotere og åbne modalen', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest', event_date: '2026-07-01', location: 'København' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/fest/a.jpg' });

		const data = await runLoad(makePlatform(db, 'https://cdn.example.com'));
		const event = data.cycle[0].event;
		expect(event).toMatchObject({
			id: 1,
			name: 'Fest',
			event_date: '2026-07-01',
			location: 'København'
		});
		expect(event.images).toEqual([
			{
				id: 10,
				caption: null,
				alt: null,
				url: 'https://cdn.example.com/events/fest/a.jpg',
				isCover: false
			}
		]);
	});

	it('bruger /images-ruten når ingen base-URL er sat', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/fest/a.jpg' });

		const data = await runLoad(makePlatform(db));
		expect(data.cycle[0].image.url).toBe('/images/events/fest/a.jpg');
	});

	it('returnerer artists til eventmodalen', async () => {
		const db = createFakeD1();
		db._seedArtist({ id: 5, name: 'Faustix' });
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/fest/a.jpg' });

		const data = await runLoad(makePlatform(db));
		expect(data.artists).toEqual([{ id: 5, name: 'Faustix' }]);
	});

	it('kortlægger artistens navn på eventet', async () => {
		const db = createFakeD1();
		db._seedArtist({ id: 5, name: 'Faustix' });
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest' });
		db._events[0].artist_id = 5;
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/fest/a.jpg' });

		const data = await runLoad(makePlatform(db));
		expect(data.cycle[0].event.artist_id).toBe(5);
		expect(data.cycle[0].event.artistName).toBe('Faustix');
	});

	it('leverer ét element pr. event med billeder i cyklussen', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'a', name: 'A' });
		db._seedEvent({ id: 2, slug: 'b', name: 'B' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/a/1.jpg' });
		db._seedImage({ id: 11, event_id: 1, r2_key: 'events/a/2.jpg' });
		db._seedImage({ id: 20, event_id: 2, r2_key: 'events/b/1.jpg' });

		const data = await runLoad(makePlatform(db));
		expect(data.cycle.map((entry) => entry.event.id).sort()).toEqual([1, 2]);
	});
});
