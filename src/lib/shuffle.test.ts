import { describe, it, expect } from 'vitest';
import { pickRandom, pickEventPicture, buildEventPictureCycle } from '$lib/shuffle';

describe('pickRandom', () => {
	it('returnerer undefined for en tom liste', () => {
		expect(pickRandom([])).toBeUndefined();
	});

	it('returnerer det eneste element i en liste med ét element', () => {
		expect(pickRandom(['a'])).toBe('a');
	});

	it('vælger element ud fra random-værdien', () => {
		const items = ['a', 'b', 'c'];
		expect(pickRandom(items, () => 0)).toBe('a');
		expect(pickRandom(items, () => 0.5)).toBe('b');
		expect(pickRandom(items, () => 0.99)).toBe('c');
	});

	it('klemmer indekset når random returnerer 1', () => {
		expect(pickRandom(['a', 'b', 'c'], () => 1)).toBe('c');
	});
});

describe('pickEventPicture', () => {
	it('returnerer undefined når ingen events har billeder', () => {
		expect(pickEventPicture([], () => 0.5)).toBeUndefined();
		expect(pickEventPicture([{ id: 1, images: [] as { id: number }[] }], () => 0.5)).toBeUndefined();
	});

	it('undlader events uden billeder som kandidater', () => {
		const events = [
			{ id: 1, images: [{ id: 11 }] },
			{ id: 2, images: [] as { id: number }[] }
		];
		const result = pickEventPicture(events, () => 0);
		expect(result?.event.id).toBe(1);
	});

	it('vælger ét tilfældigt billede af gangen', () => {
		const events = [
			{ id: 1, images: [{ id: 11 }, { id: 12 }] },
			{ id: 2, images: [{ id: 21 }, { id: 22 }] }
		];
		const result = pickEventPicture(events, () => 0.99);
		expect(result).toBeDefined();
		const event = events.find((e) => e.id === result?.event.id);
		expect(event?.images).toContain(result?.image);
	});

	it('vælger et billede fra det valgte event (tilfældig kandidat)', () => {
		const events = [{ id: 1, images: [{ id: 11 }, { id: 12 }, { id: 13 }] }];
		const result = pickEventPicture(events, () => 0);
		expect(result?.image.id).toBe(11);
	});
});

describe('buildEventPictureCycle', () => {
	it('giver en tom cyklus når ingen events har billeder', () => {
		expect(buildEventPictureCycle([], () => 0.5)).toEqual([]);
		expect(buildEventPictureCycle([{ id: 1, images: [] as { id: number }[] }], () => 0.5)).toEqual([]);
	});

	it('har ét element pr. event med billeder', () => {
		const events = [
			{ id: 1, images: [{ id: 11 }] },
			{ id: 2, images: [] as { id: number }[] },
			{ id: 3, images: [{ id: 31 }] }
		];
		const cycle = buildEventPictureCycle(events, () => 0.5);
		expect(cycle.map((c) => c.event.id).sort()).toEqual([1, 3]);
	});

	it('parrer hvert event med ét af dets egne billeder', () => {
		const events = [
			{ id: 1, images: [{ id: 11 }, { id: 12 }] },
			{ id: 2, images: [{ id: 21 }, { id: 22 }] }
		];
		const cycle = buildEventPictureCycle(events, () => 0.99);
		for (const entry of cycle) {
			expect(entry.event.images).toContain(entry.image);
		}
	});

	it('blander rækkefølgen af events', () => {
		const events = [
			{ id: 1, images: [{ id: 11 }] },
			{ id: 2, images: [{ id: 21 }] },
			{ id: 3, images: [{ id: 31 }] }
		];
		// Med random() = 0 bytter Fisher–Yates hvert element med indeks 0.
		const cycle = buildEventPictureCycle(events, () => 0);
		expect(cycle.map((c) => c.event.id)).toEqual([2, 3, 1]);
	});
});
