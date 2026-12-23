import { describe, it, expect } from 'vitest';
import { pickRandom, pickEventPicture } from '$lib/shuffle';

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
		// random() = 0 vælger altid det første element, hvilket aldrig må
		// være event 2, da det ikke har noget billede at vise.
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
		// Det valgte billede skal stamme fra det valgte event.
		const event = events.find((e) => e.id === result?.event.id);
		expect(event?.images).toContain(result?.image);
	});

	it('vælger et billede fra det valgte event (tilfældig kandidat)', () => {
		const events = [{ id: 1, images: [{ id: 11 }, { id: 12 }, { id: 13 }] }];
		// Indeks 0 i billedlisten → billede 11, og kun ét event at vælge.
		const result = pickEventPicture(events, () => 0);
		expect(result?.image.id).toBe(11);
	});
});
