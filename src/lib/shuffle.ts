/**
 * Hjælpefunktioner til tilfældig udvælgelse og blanding af event-billeder
 * på forsiden.
 *
 * Forsiden viser ét tilfældigt billede pr. event, og rækkefølgen af events
 * blandes, så forsiden varierer fra besøg til besøg. Funktionerne er rene
 * (de muterer ikke input) og tager en valgfri `random`, så de kan testes
 * deterministisk.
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
 * Returnerer en blandet kopi af listen (Fisher–Yates). Input muteres ikke.
 */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const safeJ = Math.min(Math.max(j, 0), i);
    [result[i], result[safeJ]] = [result[safeJ], result[i]];
  }
  return result;
}

/**
 * Vælger ét tilfældigt billede for hvert event og blander rækkefølgen af
 * events. Events uden billeder udelades, da der ikke er noget at vise.
 *
 * Returnerer en ny liste, hvor hvert element er `{ event, image }` i blandet
 * rækkefølge.
 */
export function pickEventPictures<TEvent extends { images: readonly unknown[] }>(
  events: readonly TEvent[],
  random: () => number = Math.random
): { event: TEvent; image: TEvent['images'][number] }[] {
  const withPictures: { event: TEvent; image: TEvent['images'][number] }[] = [];
  for (const event of events) {
    const image = pickRandom(event.images, random);
    if (image !== undefined) {
      withPictures.push({ event, image });
    }
  }
  return shuffle(withPictures, random);
}
