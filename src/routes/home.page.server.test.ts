import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { load } from './+page.server';

/**
 * Minimal in-memory D1-stub der understøtter de SQL-forespørgsler
 * homepage-loadet bruger (events og event_images).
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
				throw new Error(`Unsupported SQL: ${q}`);
			}
		};
		return statement;
	};

	return {
		prepare,
		_events: events,
		_images: images,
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
		_seedImage: (row: { id: number; event_id: number; r2_key: string }) => {
			images.push({
				id: row.id,
				event_id: row.event_id,
				r2_key: row.r2_key,
				caption: null,
				alt: null,
				content_type: 'image/jpeg',
				sort_order: 0,
				is_cover: 0,
				created_at: 0
			});
		}
	};
}

function makePlatform(db: unknown, r2PublicUrl?: string) {
	return { env: { DB: db, R2_PUBLIC_URL: r2PublicUrl } } as App.Platform;
}

type LoadResult = {
	logoUrl: string;
	heroBackgroundUrl: string;
	eventPictures: {
		id: number;
		name: string;
		date: string | null;
		location: string | null;
		imageUrl: string;
	}[];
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

	it('returnerer tom eventPictures når databasen mangler', async () => {
		const data = await runLoad(undefined);
		expect(data.eventPictures).toEqual([]);
	});

	it('returnerer tom eventPictures når databasen fejler', async () => {
		const brokenDb = {
			prepare() {
				throw new Error('D1_ERROR: no such table: events');
			}
		};
		const data = await runLoad(makePlatform(brokenDb));
		expect(data.eventPictures).toEqual([]);
		expect(errorSpy).toHaveBeenCalled();
	});

	it('vælger ét billede pr. event og udelader events uden billeder', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest', event_date: '2026-07-01', location: 'København' });
		db._seedEvent({ id: 2, slug: 'tom', name: 'Tom' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/fest/a.jpg' });
		db._seedImage({ id: 11, event_id: 1, r2_key: 'events/fest/b.jpg' });

		const data = await runLoad(makePlatform(db, 'https://cdn.example.com'));
		expect(data.eventPictures).toHaveLength(1);
		expect(data.eventPictures[0].id).toBe(1);
		expect(data.eventPictures[0].name).toBe('Fest');
		expect(data.eventPictures[0].date).toBe('2026-07-01');
		expect(data.eventPictures[0].location).toBe('København');
		expect([
			'https://cdn.example.com/events/fest/a.jpg',
			'https://cdn.example.com/events/fest/b.jpg'
		]).toContain(data.eventPictures[0].imageUrl);
	});

	it('bruger /images-ruten når ingen base-URL er sat', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'fest', name: 'Fest' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/fest/a.jpg' });

		const data = await runLoad(makePlatform(db));
		expect(data.eventPictures[0].imageUrl).toBe('/images/events/fest/a.jpg');
	});

	it('viser én billede pr. event på tværs af flere events', async () => {
		const db = createFakeD1();
		db._seedEvent({ id: 1, slug: 'a', name: 'A' });
		db._seedEvent({ id: 2, slug: 'b', name: 'B' });
		db._seedImage({ id: 10, event_id: 1, r2_key: 'events/a/1.jpg' });
		db._seedImage({ id: 11, event_id: 1, r2_key: 'events/a/2.jpg' });
		db._seedImage({ id: 20, event_id: 2, r2_key: 'events/b/1.jpg' });

		const data = await runLoad(makePlatform(db));
		expect(data.eventPictures).toHaveLength(2);
		expect(data.eventPictures.map((p) => p.id).sort()).toEqual([1, 2]);
	});
});
