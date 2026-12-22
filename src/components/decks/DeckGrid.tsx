'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import NextLink from 'next/link';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import ButtonBase from '@mui/material/ButtonBase';
import { keyframes } from '@emotion/react';
import { canHover, dmf, easeOut, fonts, size } from '@/theme';
import type { Deck } from '@/lib/content';
import { deckTags, DECK_TAGS, TAG_HINTS, type DeckTag } from '@/lib/deckProfile';
import { closest } from '@/lib/fuzzy';
import { readDeckSort, saveDeckSort, type DeckSort } from '@/lib/deckSort';
import SearchBox from '../SearchBox';

type Sort = DeckSort;

// Cut corners (top-right + bottom-left), echoing the notched buttons.
const CUT = 18;
const CLIP = `polygon(0 0, calc(100% - ${CUT}px) 0, 100% ${CUT}px, 100% 100%, ${CUT}px 100%, 0 calc(100% - ${CUT}px))`;

/** Tiles rise in one after another when the grid appears (and when a search brings one back). */
const tileIn = keyframes`
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: none; }
`;
const TILE_STAGGER_MS = 40;
/** The 13th tile on comes in with the 12th, so a long list doesn't keep the last ones waiting. */
const TILE_STAGGER_MAX = 12;

/** Shown when a deck has no cover image. */
function CoverFallback() {
  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        background: `repeating-linear-gradient(45deg, rgba(56,200,255,0.06) 0 8px, transparent 8px 16px), ${dmf.surface}`,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <Box sx={{ width: '26%', aspectRatio: '1', border: `3px solid ${dmf.ice}`, transform: 'rotate(45deg)', display: 'grid', placeItems: 'center' }}>
        <Box sx={{ width: '45%', aspectRatio: '1', bgcolor: dmf.orange }} />
      </Box>
    </Box>
  );
}

function DeckTile({ deck, tags, now, position }: { deck: Deck; tags: DeckTag[]; now: number | null; position: number }) {
  // Built pages show the tag as of build time; in the browser it's re-checked against today's date,
  // so it disappears after 30 days even without a rebuild.
  const isNew = now === null ? deck.isNew : deck.newUntil !== null && now < deck.newUntil;
  return (
    <Box
      component={NextLink}
      href={`/deck/?d=${encodeURIComponent(deck.id)}`}
      sx={{
        display: 'block',
        textDecoration: 'none',
        // "backwards": the entrance only holds the tile before it starts, so afterwards the hover
        // and press transforms work as usual
        animation: `${tileIn} 400ms ${easeOut} ${Math.min(position, TILE_STAGGER_MAX) * TILE_STAGGER_MS}ms backwards`,
        '&:focus-visible': { outline: `2px solid ${dmf.orange}`, outlineOffset: 3 },
        // Outer layer = the border (clip-path can't use real borders)
        position: 'relative',
        p: '2px',
        clipPath: CLIP,
        bgcolor: 'rgba(232,238,247,0.18)',
        transform: 'translateY(0)',
        transition: `transform 200ms ${easeOut}, background-color 200ms ${easeOut}`,
        willChange: 'transform',
        // Hover: the tile lifts, its frame turns orange, the art leans in a little
        [canHover]: {
          '&:hover': { transform: 'translateY(-6px)', bgcolor: dmf.orange },
          '&:hover .deck-art': { transform: 'scale(1.04)' },
          '&:hover .deck-title': { color: dmf.orange },
          '&:active': { transform: 'translateY(-6px) scale(0.98)' },
        },
        // Pressed (touch screens; the hover version keeps the lift)
        '&:active': { transform: 'scale(0.98)' },
      }}
    >
      <Box sx={{ position: 'relative', aspectRatio: '4 / 5', overflow: 'hidden', clipPath: CLIP, bgcolor: dmf.bgDeep }}>
        {/* Art */}
        {deck.imgSrc ? (
          <Box
            className="deck-art"
            component="img"
            src={deck.imgSrc}
            alt={`${deck.title} cover art`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            sx={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center 30%',
              transform: 'scale(1)',
              transition: `transform 400ms ${easeOut}`,
              // Keep the image on its own GPU layer all the time, so it doesn't snap
              // by a sub-pixel when the zoom-out animation ends.
              willChange: 'transform',
              backfaceVisibility: 'hidden',
            }}
          />
        ) : (
          <CoverFallback />
        )}

        {/* Bottom shade so the title stays readable */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(180deg, rgba(6,14,28,0) 30%, rgba(6,14,28,0.78) 62%, ${dmf.bgDeep} 100%)`,
          }}
        />

        {/* New tag */}
        {isNew && (
          <Box
            sx={{
              position: 'absolute',
              top: 10,
              left: 10,
              px: 1,
              py: 0.25,
              bgcolor: dmf.orange,
              boxShadow: '0 2px 8px rgba(0,0,0,0.6)',
              fontFamily: fonts.display,
              fontWeight: 700,
              fontSize: size.small,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: dmf.ink,
            }}
          >
            New
          </Box>
        )}

        {/* Title block: name, and how the deck plays */}
        <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, p: { xs: 1.5, md: 2 }, pl: { xs: 2, md: 2.5 } }}>
          <Typography
            className="deck-title"
            component="h3"
            sx={{
              fontFamily: fonts.display,
              fontWeight: 700,
              fontSize: { xs: '1.05rem', md: size.sub },
              lineHeight: 1.1,
              color: dmf.text,
              transition: 'color 150ms',
            }}
          >
            {deck.title}
          </Typography>
          {/* Room for 2 lines of tags, so every tile's title sits at the same height (with no tags too) */}
          <Typography
            sx={{ mt: 0.5, minHeight: '2.8em', fontFamily: fonts.display, fontWeight: 600, fontSize: size.small, lineHeight: 1.4, color: dmf.ice }}
          >
            {/* Each tag stays whole: a narrow tile wraps between tags, never inside one or after a dot */}
            {tags.map((t, i) => (
              <Fragment key={t}>
                {i > 0 && ' '}
                <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
                  {i > 0 && '· '}
                  {t}
                </Box>
              </Fragment>
            ))}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

/** A tag in the filter: shown with it ("in"), shown without it ("out"), or not filtered on (absent). */
type TagState = 'in' | 'out';
type TagFilters = Partial<Record<DeckTag, TagState>>;
/**
 * How the "in" tags combine: OR = any of them, AND = all of them (AND with just one tag = decks with
 * only that tag). "Out" tags always rule a deck out.
 */
type Match = 'or' | 'and';

/** Click order on a tag: off -> in -> out -> off. */
const NEXT_STATE: Record<'off' | TagState, TagState | undefined> = { off: 'in', in: 'out', out: undefined };

function matches(deckTags: DeckTag[], filters: TagFilters, match: Match): boolean {
  const ins = DECK_TAGS.filter((t) => filters[t] === 'in');
  const outs = DECK_TAGS.filter((t) => filters[t] === 'out');
  if (outs.some((t) => deckTags.includes(t))) return false;
  if (ins.length === 0) return true;
  // AND with a single tag: decks of only that kind (e.g. Synchro and nothing else)
  if (match === 'and' && ins.length === 1) return deckTags.length === 1 && deckTags[0] === ins[0];
  return match === 'and' ? ins.every((t) => deckTags.includes(t)) : ins.some((t) => deckTags.includes(t));
}

/** "with Synchro or Xyz and without Link", for the no-results message. */
function describeFilters(filters: TagFilters, match: Match): string {
  const ins = DECK_TAGS.filter((t) => filters[t] === 'in');
  const outs = DECK_TAGS.filter((t) => filters[t] === 'out');
  const withText = match === 'and' && ins.length === 1 ? `with only ${ins[0]}` : `with ${ins.join(match === 'and' ? ' and ' : ' or ')}`;
  return [ins.length ? withText : '', outs.length ? `without ${outs.join(' or ')}` : '']
    .filter(Boolean)
    .join(' and ');
}

/** Small two-way switch, styled like the sort toggle. */
const segmented = {
  '& .MuiToggleButton-root': {
    px: 2,
    fontFamily: fonts.display,
    fontSize: size.ui,
    fontWeight: 700,
    letterSpacing: '0.08em',
    color: dmf.textMuted,
    borderColor: 'rgba(232,238,247,0.25)',
  },
  // Selected: orange, like every other control
  '& .Mui-selected': { color: `${dmf.ink} !important`, bgcolor: `${dmf.orange} !important` },
} as const;

/**
 * Tag filter: an OR / AND switch, then one button per tag some deck has. Each click moves a tag on:
 * off -> with it (orange) -> without it (blue, struck through) -> off.
 */
function TagFilter({
  counts,
  filters,
  match,
  onToggle,
  onMatch,
}: {
  counts: Record<DeckTag, number>;
  filters: TagFilters;
  match: Match;
  onToggle: (t: DeckTag) => void;
  onMatch: (m: Match) => void;
}) {
  const tags = DECK_TAGS.filter((t) => counts[t] > 0);
  if (tags.length === 0) return null;
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={match}
        onChange={(_, v: Match | null) => v && onMatch(v)}
        aria-label="Match decks with any or all of the chosen tags"
        // Both halves the same width, whichever word is longer
        sx={{ ...segmented, mr: 1, '& .MuiToggleButton-root': { ...segmented['& .MuiToggleButton-root'], py: 0.5, width: 64 } }}
      >
        <ToggleButton value="or" title="Decks with any of the chosen tags">
          Or
        </ToggleButton>
        <ToggleButton value="and" title="Decks with all of the chosen tags (with one tag: decks with only that tag)">
          And
        </ToggleButton>
      </ToggleButtonGroup>
      <Box role="group" aria-label="Filter by card type" sx={{ display: 'contents' }}>
        {tags.map((t) => {
          const state = filters[t];
          const on = state === 'in';
          const not = state === 'out';
          return (
            <ButtonBase
              key={t}
              aria-label={`${t}: ${on ? 'decks with it' : not ? 'decks without it' : 'not filtered'}`}
              title={`${TAG_HINTS[t]}. Click: with ${t} → without ${t} → off`}
              onClick={() => onToggle(t)}
              sx={{
                px: 1.5,
                py: 0.75,
                gap: 0.75,
                // With: filled orange. Without: filled blue. Off: outlined.
                border: `1px solid ${on ? dmf.orange : not ? dmf.ice : 'rgba(232,238,247,0.25)'}`,
                bgcolor: on ? dmf.orange : not ? dmf.ice : 'transparent',
                color: on || not ? dmf.ink : dmf.text,
                fontFamily: fonts.display,
                fontWeight: 700,
                fontSize: size.ui,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                transition: 'background-color 150ms, border-color 150ms, color 150ms',
                [canHover]: { '&:hover': on ? { bgcolor: '#ffa565' } : not ? { bgcolor: '#7ad9ff' } : { borderColor: dmf.orange, color: dmf.orange } },
              }}
            >
              {/* Without it: the name is struck through */}
              <Box component="span" sx={{ textDecoration: not ? 'line-through' : 'none', textDecorationThickness: 2 }}>
                {t}
              </Box>
              <Box component="span" sx={{ fontWeight: 600, opacity: 0.75 }}>
                {counts[t]}
              </Box>
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}

/** A button that looks like a text link (orange, underlined). */
const linkButton = {
  p: 0,
  fontFamily: fonts.body,
  fontSize: 'inherit',
  fontWeight: 600,
  color: dmf.orange,
  textDecoration: 'underline',
  textDecorationThickness: 2,
  textUnderlineOffset: 4,
  verticalAlign: 'baseline',
} as const;

export default function DeckGrid({ decks }: { decks: Deck[] }) {
  const [query, setQuery] = useState('');
  // Remembered across reloads (the grid only renders in the browser, once the decks are in)
  const [sort, setSortState] = useState<Sort>(readDeckSort);
  const setSort = (s: Sort) => {
    setSortState(s);
    saveDeckSort(s);
  };
  const [filters, setFilters] = useState<TagFilters>({});
  const [match, setMatch] = useState<Match>('or');
  const filtering = Object.keys(filters).length > 0;
  const tagsOf = useMemo(() => new Map(decks.map((d) => [d.id, deckTags(d)])), [decks]);
  // Today's date, read after the page loads (null during the first render, which matches the built HTML)
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);

  const counts = useMemo(() => {
    const c = Object.fromEntries(DECK_TAGS.map((t) => [t, 0])) as Record<DeckTag, number>;
    for (const d of decks) for (const t of tagsOf.get(d.id) ?? []) c[t]++;
    return c;
  }, [decks, tagsOf]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = q
      ? decks.filter(
          (d) => d.title.toLowerCase().includes(q) || d.id.toLowerCase().includes(q),
        )
      : [...decks];
    if (filtering) list = list.filter((d) => matches(tagsOf.get(d.id) ?? [], filters, match));
    return sort === 'az' ? list.sort((a, b) => a.title.localeCompare(b.title)) : list; // decks arrive newest-first
  }, [decks, query, sort, filters, match, filtering, tagsOf]);

  const suggestion = useMemo(
    () => (visible.length === 0 && query.trim() ? closest(query, decks, (d) => [d.title]) : null),
    [visible.length, query, decks],
  );
  const toggleTag = (t: DeckTag) =>
    setFilters((cur) => {
      const next = { ...cur };
      const state = NEXT_STATE[cur[t] ?? 'off'];
      if (state) next[t] = state;
      else delete next[t];
      return next;
    });
  const clearAll = () => {
    setQuery('');
    setFilters({});
  };
  const q = query.trim();

  return (
    <Box>
      {/* Toolbar */}
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <SearchBox value={query} onChange={setQuery} label="Search decks" placeholder="Search decks" />
        <ToggleButtonGroup
          exclusive
          size="small"
          value={sort}
          onChange={(_, v: Sort | null) => v && setSort(v)}
          aria-label="Sort decks"
          sx={segmented}
        >
          <ToggleButton value="newest">Newest</ToggleButton>
          <ToggleButton value="az">A–Z</ToggleButton>
        </ToggleButtonGroup>
      </Box>
      <Box sx={{ mb: 5 }}>
        <TagFilter counts={counts} filters={filters} match={match} onToggle={toggleTag} onMatch={setMatch} />
      </Box>

      {visible.length === 0 ? (
        <Box role="status" sx={{ py: 6 }}>
          <Typography sx={{ color: dmf.text, mb: 1 }}>
            {q ? `No decks match “${q}”${filtering ? ` ${describeFilters(filters, match)}` : ''}.` : `No decks ${describeFilters(filters, match)}.`}
          </Typography>
          {suggestion && (
            <Typography sx={{ color: dmf.text, mb: 1 }}>
              Did you mean{' '}
              <ButtonBase
                onClick={() => {
                  setQuery(suggestion.title);
                  setFilters({});
                }}
                sx={linkButton}
              >
                {suggestion.title}
              </ButtonBase>
              ?
            </Typography>
          )}
          <ButtonBase onClick={clearAll} sx={{ ...linkButton, mt: 1 }}>
            {filtering && q ? 'Clear search and filters' : filtering ? 'Clear filters' : 'Clear search'}
          </ButtonBase>
        </Box>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(4, 1fr)', lg: 'repeat(5, 1fr)' },
            columnGap: { xs: 2.5, md: 4 },
            rowGap: { xs: 2.5, md: 4 },
          }}
        >
          {visible.map((deck, i) => (
            <DeckTile key={deck.id} deck={deck} tags={tagsOf.get(deck.id) ?? []} now={now} position={i} />
          ))}
        </Box>
      )}
    </Box>
  );
}
