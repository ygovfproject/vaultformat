/**
 * The Decks page's sort (Newest / A–Z), remembered in this browser so it survives reloads and
 * sets the order of the deck page's previous / next links.
 */
export type DeckSort = 'newest' | 'az';

const KEY = 'vault-format:deck-sort';

/** The saved sort, or 'newest' (also when storage is blocked, e.g. some private windows). */
export function readDeckSort(): DeckSort {
  try {
    return window.localStorage.getItem(KEY) === 'az' ? 'az' : 'newest';
  } catch {
    return 'newest';
  }
}

export function saveDeckSort(sort: DeckSort): void {
  try {
    window.localStorage.setItem(KEY, sort);
  } catch {
    // Storage blocked: the choice just isn't remembered
  }
}
