import type { DeckJson } from './content';

/**
 * A deck's tags: what kinds of special cards it plays, from `deck_content` in decks.json (set in
 * the admin). Always shown in this order, whatever order decks.json lists them in.
 */
export const DECK_TAGS = ['Ritual', 'Spellform', 'Fusion', 'Synchro', 'Xyz', 'Link'] as const;
export type DeckTag = (typeof DECK_TAGS)[number];

/** One line per tag, for the filter buttons' tooltips. */
export const TAG_HINTS: Record<DeckTag, string> = {
  Ritual: 'Decks that play Ritual Monsters',
  Spellform: 'Decks that play Spellform Monsters (Vault Format errata of Pendulum Monsters)',
  Fusion: 'Decks that play Fusion Monsters',
  Synchro: 'Decks that play Synchro Monsters',
  Xyz: 'Decks that play Xyz Monsters',
  Link: 'Decks that play Link Monsters',
};

/** "synchro" -> "Synchro" (case doesn't matter); unknown values are left out. */
const BY_KEY = new Map<string, DeckTag>(DECK_TAGS.map((t) => [t.toLowerCase(), t]));

/** The deck's tags, in DECK_TAGS order. A deck without `deck_content` has none. */
export function deckTags(deck: Pick<DeckJson, 'deck_content'>): DeckTag[] {
  const found = new Set<DeckTag>();
  for (const value of Array.isArray(deck.deck_content) ? deck.deck_content : []) {
    const tag = BY_KEY.get(String(value).trim().toLowerCase());
    if (tag) found.add(tag);
  }
  return DECK_TAGS.filter((t) => found.has(t));
}
