import { bossCardId, readDecksJson } from './content';
import { cardData, cardImageUrl } from './fileServer';

export type BossCard = { deckId: string; deckTitle: string; name: string; image: string };

/**
 * `count` random decks' boss cards for the home page, each linking to its deck. Decks in `avoid`
 * (the ones on screen now) are only used when there aren't enough others, so a new pick shows
 * new bosses.
 */
export async function getBossCards(count = 6, avoid: string[] = []): Promise<BossCard[]> {
  const decks = await readDecksJson();
  const withBoss = await Promise.all(
    decks.map(async (d) => {
      const id = bossCardId(d);
      const data = id ? await cardData(id).catch(() => null) : null;
      return id && data?.name ? { card: { deckId: d.id, deckTitle: d.title, name: data.name, image: cardImageUrl(id) } } : null;
    }),
  );
  const all = withBoss.filter((b): b is NonNullable<typeof b> => b !== null);
  // A different pick on every visit (Fisher–Yates shuffle)
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  // Stable sort: the shuffled order stays, decks on screen now go to the back
  all.sort((a, b) => Number(avoid.includes(a.card.deckId)) - Number(avoid.includes(b.card.deckId)));
  return all.slice(0, count).map((b) => b.card);
}
