<script lang="ts">
  import Seo from '$lib/components/Seo.svelte';
  import EventModal from '$lib/components/EventModal.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  // Paginated picture grid.
  const COLUMNS_DESKTOP = 3;
  const COLUMNS_MOBILE = 2;
  const ROWS_PER_PAGE = 3;

  // Time before the next page slides in.
  const SLIDE_MS = 5_000;

  // The event whose modal is open.
  let activeEntry = $state<(typeof data.cycle)[number] | null>(null);

  let cycle = $derived(data.cycle);

  // Page size depends on the number of columns.
  let columns = $state(COLUMNS_DESKTOP);
  let pageSize = $derived(columns * ROWS_PER_PAGE);
  let pageCount = $derived(Math.max(1, Math.ceil(cycle.length / pageSize)));
  let page = $state(0);

  // The visible entries get re-shuffled on every slide, so the grid keeps
  // showing new pictures instead of only moving a highlight.
  let order = $state<number[]>([]);
  let shuffled = $derived(order.length === cycle.length ? order.map((i) => cycle[i]) : [...cycle]);
  let paged = $derived(
    pageCount <= 1
      ? [shuffled]
      : Array.from({ length: pageCount }, (_, i) =>
          shuffled.slice(i * pageSize, (i + 1) * pageSize)
        )
  );

  // Reset the page if it falls out of bounds.
  $effect(() => {
    if (page >= pageCount) page = 0;
  });

  // Keep the column count in sync with the breakpoint.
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

  function reshuffle() {
    const indices = cycle.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    order = indices;
  }

  // Advance to the next page on a timer, re-shuffling the pictures (paused
  // while a modal is open).
  $effect(() => {
    if (cycle.length <= 1 || activeEntry) return;

    const timer = setInterval(() => {
      reshuffle();
      page = (page + 1) % pageCount;
    }, SLIDE_MS);
    return () => clearInterval(timer);
  });

  function goToPage(next: number) {
    reshuffle();
    page = (next + pageCount) % pageCount;
  }
</script>

<Seo
  title="Tour Group"
  description="Tour Group — lighting design and production for events."
  path="/"
  image={data.logoUrl}
/>

<!-- Fixed background image -->
<div class="page-bg" aria-hidden="true" style="--hero-bg: url({data.heroBackgroundUrl});"></div>

<!-- Hero -->
<section class="hero">
  <div class="label">Lighting & Set Design</div>
  <h1>
    <img class="hero-logo" src={data.logoUrl} alt="Tour Group" />
  </h1>
</section>

<!-- Paginated picture grid -->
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

  /* Fixed background image. */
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

  /* Dimming layer for readability. */
  .page-bg::after {
    content: '';
    position: absolute;
    inset: 0;
    background: rgba(10, 10, 10, 0.72);
  }

  .hero {
    position: relative;
  }

  .event-pictures-section {
    padding-top: 0;
  }

  /* Viewport for the sliding picture pages. */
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

  /* Hover overlay with the event name. */
  .picture-panel {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: flex-end;
    padding: 0.6rem 0.7rem;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.72), rgba(0, 0, 0, 0) 46%);
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.3s var(--ease), visibility 0.3s var(--ease);
  }

  .event-picture:hover .picture-panel,
  .event-picture:focus-visible .picture-panel {
    opacity: 1;
    visibility: visible;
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

  /* Prev/next page arrows. */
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
