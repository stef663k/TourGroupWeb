<script lang="ts">
  import Seo from '$lib/components/Seo.svelte';
  import EventModal from '$lib/components/EventModal.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  // The grid pages through the event pictures a screen at a time, like the
  // paginated gallery on cmy.dk. A page holds as many tiles as fit the
  // columns × the fixed row height.
  const COLUMNS_DESKTOP = 3;
  const COLUMNS_MOBILE = 2;
  const ROWS_PER_PAGE = 3;

  // How long a page stays on screen before the next one slides in.
  const SLIDE_MS = 5_000;

  // Which event's modal is open (null when closed).
  let activeEntry = $state<(typeof data.cycle)[number] | null>(null);

  // The server built a shuffled rotation cycle of events (one random image
  // per event). We chunk it into fixed-size pages so the gallery can slide
  // between them without repeating an event within a page.
  let cycle = $derived(data.cycle);

  // Page size depends on viewport: the grid is 3 columns on desktop and 2 on
  // mobile, and we fix 3 rows per page whatever the width.
  let columns = $state(COLUMNS_DESKTOP);
  let pageSize = $derived(columns * ROWS_PER_PAGE);
  let pageCount = $derived(Math.max(1, Math.ceil(cycle.length / pageSize)));
  let page = $state(0);
  let paged = $derived(
    pageCount <= 1
      ? [cycle]
      : Array.from({ length: pageCount }, (_, i) => cycle.slice(i * pageSize, (i + 1) * pageSize))
  );

  // Keep the paging index inside bounds when the page count shrinks.
  $effect(() => {
    if (page >= pageCount) page = 0;
  });

  // Track the breakpoint so the page size matches the rendered grid.
  $effect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 720px)');
    const apply = () => {
      columns = mq.matches ? COLUMNS_DESKTOP : COLUMNS_MOBILE;
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  });

  // Slide to the next page on an interval. The timer pauses while a modal is
  // open and when there is only one page, so the picture a visitor is reading
  // never changes underneath them.
  $effect(() => {
    if (pageCount <= 1 || activeEntry) return;

    const timer = setInterval(() => {
      page = (page + 1) % pageCount;
    }, SLIDE_MS);
    return () => clearInterval(timer);
  });

  function goToPage(next: number) {
    page = (next + pageCount) % pageCount;
  }
</script>

<Seo
  title="Tour Group"
  description="Tour Group — lighting design and production for events."
  path="/"
  image={data.logoUrl}
/>

<!-- Fast baggrundsbillede der dækker hele siden og følger med ved scroll -->
<div class="page-bg" aria-hidden="true" style="--hero-bg: url({data.heroBackgroundUrl});"></div>

<!-- Hero -->
<section class="hero">
  <div class="label">Lighting & Set Design</div>
  <h1>
    <img class="hero-logo" src={data.logoUrl} alt="Tour Group" />
  </h1>
</section>

<!-- Event pictures — a paginated grid that slides to the next page of
     pictures every few seconds. Each tile opens the event modal for the
     event it belongs to. -->
{#if cycle.length > 0}
  <section class="event-pictures-section">
    <div
      class="event-pictures"
      aria-roledescription="carousel"
      aria-label="Event pictures"
      style="--page: {page}; --page-count: {pageCount};"
    >
      {#each paged as entries, pageIndex (pageIndex)}
        <ul class="event-pictures__page" class:active={pageIndex === page} aria-hidden={pageIndex !== page}>
          {#each entries as entry (entry.event.id)}
            <li>
              <button
                type="button"
                class="event-picture"
                aria-haspopup="dialog"
                aria-expanded={activeEntry?.event.id === entry.event.id}
                aria-label="More about {entry.event.name}"
                tabindex={pageIndex === page ? 0 : -1}
                onclick={() => (activeEntry = entry)}
              >
                <img
                  src={entry.image.url}
                  alt={entry.event.name}
                  loading="lazy"
                  decoding="async"
                />
                <span class="picture-panel">
                  <span class="picture-name">{entry.event.name}</span>
                </span>
              </button>
            </li>
          {/each}
        </ul>
      {/each}

      {#if pageCount > 1}
        <nav class="event-pictures-nav" aria-label="Event picture pages">
          <button
            type="button"
            class="nav-arrow prev"
            aria-label="Previous pictures"
            onclick={() => goToPage(page - 1)}
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            type="button"
            class="nav-arrow next"
            aria-label="Next pictures"
            onclick={() => goToPage(page + 1)}
          >
            <span aria-hidden="true">→</span>
          </button>
        </nav>
      {/if}
    </div>
  </section>

  {#if activeEntry}
    <EventModal
      event={activeEntry.event}
      owner={false}
      artists={data.artists}
      onclose={() => (activeEntry = null)}
    />
  {/if}
{/if}

<style>
  .hero-logo {
    display: block;
    width: 100%;
    max-width: 34rem;
    height: auto;
    margin-inline: auto;
  }

  /* Fast baggrundsbillede der dækker hele viewporten og bliver siddende
     mens indholdet ruller forbi ovenpå. */
  .page-bg {
    position: fixed;
    inset: 0;
    z-index: -1;
    background-image: var(--hero-bg);
    background-size: cover;
    background-position: center;
    filter: grayscale(1);
    opacity: 0.9;
    pointer-events: none;
  }

  /* Dæmpende lag så teksten forbliver læsbar ovenpå billedet. */
  .page-bg::after {
    content: '';
    position: absolute;
    inset: 0;
    background: rgba(10, 10, 10, 0.72);
  }

  /* Hero er nu blot indhold ovenpå det faste baggrundsbillede. */
  .hero {
    position: relative;
  }

  .event-pictures-section {
    padding-top: 0;
  }

  /* Pagineret billed-galleri: hver side fylder viewport-højden og glider ind
     fra næste side på skift. Mellemrum og kolonner følger cmy.dk-galleriet
     (3 kolonner / 4px spacing på desktop). */
  .event-pictures {
    position: relative;
    overflow: hidden;
    width: 100%;
    max-width: var(--max-width);
    margin: 0 auto;
    height: clamp(22rem, 76vh, 42rem);
  }

  .event-pictures__page {
    list-style: none;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: 1fr;
    gap: 4px;
    position: absolute;
    inset: 0;
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.5s var(--ease), visibility 0.5s var(--ease);
  }

  .event-pictures__page.active {
    opacity: 1;
    visibility: visible;
  }

  @media (min-width: 720px) {
    .event-pictures__page {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .event-pictures__page li {
    min-width: 0;
    min-height: 0;
  }

  .event-picture {
    position: relative;
    display: block;
    overflow: hidden;
    width: 100%;
    height: 100%;
    padding: 0;
    font-family: inherit;
    text-align: inherit;
    color: inherit;
    background: var(--bg-soft);
    border: 1px solid var(--line);
    border-radius: 0.375rem;
    cursor: pointer;
    transition: border-color 0.2s var(--ease);
  }

  .event-picture:hover,
  .event-picture:focus-visible {
    border-color: var(--accent);
  }

  .event-picture img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.4s var(--ease);
  }

  .event-picture:hover img,
  .event-picture:focus-visible img {
    transform: scale(1.04);
  }

  /* Panel med event-navnet der toner frem over billedet ved hover, som
     galleriets overlay på cmy.dk. */
  .picture-panel {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: flex-end;
    padding: 0.6rem 0.7rem;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.72), rgba(0, 0, 0, 0) 46%);
    opacity: 0;
    transition: opacity 0.3s var(--ease);
  }

  .event-picture:hover .picture-panel,
  .event-picture:focus-visible .picture-panel {
    opacity: 1;
  }

  .picture-name {
    color: var(--fg);
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: 0.02em;
    text-align: left;
    text-shadow: 0 1px 6px rgba(0, 0, 0, 0.85);
    overflow-wrap: anywhere;
  }

  /* Pile til at bladre mellem siderne; halvgennemsigtige og fremtræder ved
     hover, som på referencen. */
  .event-pictures-nav {
    position: absolute;
    inset: 0;
    z-index: 1;
    display: grid;
    align-items: center;
    pointer-events: none;
  }

  .nav-arrow {
    pointer-events: auto;
    align-self: center;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    margin-inline: 0.75rem;
    padding: 0;
    font-size: 1.25rem;
    line-height: 1;
    color: var(--fg);
    background: rgba(10, 10, 10, 0.5);
    border: 1px solid var(--line);
    border-radius: 999px;
    opacity: 0.55;
    cursor: pointer;
    transition: opacity 0.2s var(--ease), border-color 0.2s var(--ease);
  }

  .nav-arrow:hover,
  .nav-arrow:focus-visible {
    opacity: 1;
    border-color: var(--accent);
  }

  .nav-arrow.prev {
    justify-self: start;
  }

  .nav-arrow.next {
    justify-self: end;
  }
</style>
