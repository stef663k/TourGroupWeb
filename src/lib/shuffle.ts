/**
 * Hjælpefunktioner til tilfældig udvælgelse af event-billeder på forsiden.
 *
 * Forsiden viser ét tilfældigt billede ad gangen og roterer løbende igennem
 * events. Funktionerne er rene (de muterer ikke input) og tager en valgfri
 * `random`, så de kan testes deterministisk.
 */

/**
 * Returnerer et tilfældigt element fra en ikke-tom liste.
 * Returnerer `undefined` for en tom liste.
 */
export function pickRandom<T>(items: readonly T[], random: () => number = Math.random): T | undefined {
  if (items.length === 0) return undefined;
  const index = Math.floor(random() * items.length);
  // Klem indekset, så en random() der returnerer præcis 1 ikke går ud af listen.
  const safeIndex = Math.min(Math.max(index, 0), items.length - 1);
  return items[safeIndex];
}

/**
 * Vælger ét tilfældigt billede ad gangen.
 *
 * Hvert event med billeder udgør én kandidat, og der vælges ét tilfældigt
 * billede for hvert event, hvorefter ét event udpeges. Events uden billeder
 * har ingen kandidat og kan derfor ikke vælges.
 *
 * Returnerer `{ event, image }` eller `undefined` hvis intet event har
 * billeder.
 */
export function pickEventPicture<TEvent extends { images: readonly unknown[] }>(
  events: readonly TEvent[],
  random: () => number = Math.random
): { event: TEvent; image: TEvent['images'][number] } | undefined {
  const candidates: { event: TEvent; image: TEvent['images'][number] }[] = [];
  for (const event of events) {
    const image = pickRandom(event.images, random);
    if (image !== undefined) {
      candidates.push({ event, image });
    }
  }
  return pickRandom(candidates, random);
}

/**
 * Bygger en blandet rækkefølge af alle events med billeder, hvor hvert event
 * optræder én gang og bliver parret med ét tilfældigt af sine billeder.
 *
 * Forsiden går gennem denne liste én ad gangen og starter forfra bagefter,
 * så alle events kommer i spil, inden historien gentages. Events uden
 * billeder udelades.
 */
export function buildEventPictureCycle<TEvent extends { images: readonly unknown[] }>(
  events: readonly TEvent[],
  random: () => number = Math.random
): { event: TEvent; image: TEvent['images'][number] }[] {
  const entries: { event: TEvent; image: TEvent['images'][number] }[] = [];
  for (const event of events) {
    const image = pickRandom(event.images, random);
    if (image !== undefined) {
      entries.push({ event, image });
    }
  }

  return shuffleEntries(entries, random);
  }

/**
 * Fisher–Yates-blanding af en liste (returnerer en ny liste).
 */
function shuffleEntries<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const safeJ = Math.min(Math.max(j, 0), i);
    [result[i], result[safeJ]] = [result[safeJ], result[i]];
  }
  return result;
}
