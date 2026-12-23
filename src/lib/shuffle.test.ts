import { describe, it, expect } from 'vitest';
import { pickRandom, shuffle, pickEventPictures } from '$lib/shuffle';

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

describe('shuffle', () => {
	it('returnerer en kopi med samme elementer', () => {
		const input = [1, 2, 3];
		const result = shuffle(input, () => 0.5);
		expect(input).toEqual([1, 2, 3]);
		expect([...result].sort()).toEqual([1, 2, 3]);
	});

	it('bevarer elementer med en fast random-sekvens', () => {
		const seq = [0.1, 0.9, 0.5];
		let i = 0;
		const random = () => seq[i++ % seq.length];
		const result = shuffle(['a', 'b', 'c', 'd'], random);
		expect([...result].sort()).toEqual(['a', 'b', 'c', 'd']);
	});

	it('håndterer tom og enkelt-elementer lister', () => {
		expect(shuffle([], () => 0.5)).toEqual([]);
		expect(shuffle(['x'], () => 0.5)).toEqual(['x']);
	});
});

describe('pickEventPictures', () => {
	it('returnerer kun events med billeder', () => {
		const events = [
			{ id: 1, images: [{ id: 11 }] },
			{ id: 2, images: [] as { id: number }[] },
			{ id: 3, images: [{ id: 31 }] }
		];
		const result = pickEventPictures(events, () => 0);
		expect(result.map((r) => r.event.id).sort()).toEqual([1, 3]);
		expect(result.every((r) => r.image !== undefined)).toBe(true);
	});

	it('vælger præcis ét billede pr. event', () => {
		const events = [
			{ id: 1, images: [{ id: 11 }, { id: 12 }, { id: 13 }] },
			{ id: 2, images: [{ id: 21 }, { id: 22 }] }
		];
		const result = pickEventPictures(events, () => 0.99);
		expect(result).toHaveLength(2);
		expect(result.find((r) => r.event.id === 1)?.image.id).toBe(13);
		expect(result.find((r) => r.event.id === 2)?.image.id).toBe(22);
	});

	it('returnerer tom liste når ingen events har billeder', () => {
		const events = [{ id: 1, images: [] as { id: number }[] }];
		expect(pickEventPictures(events, () => 0.5)).toEqual([]);
	});

	it('blander rækkefølgen af events', () => {
		const events = [
			{ id: 1, images: [{ id: 11 }] },
			{ id: 2, images: [{ id: 21 }] },
			{ id: 3, images: [{ id: 31 }] }
		];
		// Med random() = 0 bytter Fisher–Yates hvert element med indeks 0,
		// hvilket giver rækkefølgen [2, 3, 1] i stedet for input-rækkefølgen.
		const result = pickEventPictures(events, () => 0);
		expect(result.map((r) => r.event.id)).toEqual([2, 3, 1]);
	});
});
