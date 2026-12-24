<script lang="ts">
  import Seo from '$lib/components/Seo.svelte';
  import EventModal from '$lib/components/EventModal.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  // How often the homepage picture changes. 10 seconds is long enough to
  // read the event name, short enough to feel like a living highlight.
  const ROTATE_MS = 10_000;

  // Which event's modal is open (null when closed). The grid shows every
  // event's picture at once, so the modal is keyed by the entry that was
  // clicked instead of a single global selection.
  let activeEntry = $state<(typeof data.cycle)[number] | null>(null);

  // The server built a shuffled rotation cycle of events (one random image
  // per event). The homepage walks the cycle and starts over at the end, so
  // every event gets a turn before the cycle repeats.
  let cycle = $derived(data.cycle);
  let index = $state(0);

  let current = $derived(cycle.length > 0 ? cycle[index % cycle.length] : null);

  // Rotate the picture on an interval. The timer only runs while the modal is
  // closed, so the event a visitor is reading never changes underneath them.
  $effect(() => {
    if (cycle.length <= 1 || activeEntry) return;

    const timer = setInterval(() => {
      index = (index + 1) % cycle.length;
    }, ROTATE_MS);
    return () => clearInterval(timer);
  });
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

<!-- Event pictures — a dense tile grid of every event's photo. Each tile
     opens the event modal for the event it belongs to. -->
{#if cycle.length > 0}
  <section class="event-pictures-section">
    <ul class="event-pictures">
      {#each cycle as entry (entry.event.id)}
        <li>
          <button
            type="button"
            class="event-picture"
            class:featured={current?.event.id === entry.event.id}
            aria-haspopup="dialog"
            aria-expanded={activeEntry?.event.id === entry.event.id}
            aria-label="More about {entry.event.name}"
            onclick={() => (activeEntry = entry)}
          >
            <img
              src={entry.image.url}
              alt={entry.event.name}
              loading="lazy"
              decoding="async"
            />
            <span class="picture-name">{entry.event.name}</span>
          </button>
        </li>
      {/each}
    </ul>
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

  /* Tæt billedemosaik: billederne ligger i en kompakt, fuldbredt grid med
     smalle mellemrum, så forsiden får en portfolio-følelse. */
  .event-pictures {
    list-style: none;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: 1fr;
    gap: clamp(0.25rem, 1vw, 0.5rem);
    width: 100%;
    max-width: var(--max-width);
    margin: 0 auto;
  }

  @media (min-width: 720px) {
    .event-pictures {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  .event-pictures li {
    min-width: 0;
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
    border-radius: 0.5rem;
    aspect-ratio: 4 / 3;
    cursor: pointer;
    transition: border-color 0.2s var(--ease);
  }

  .event-picture:hover,
  .event-picture:focus-visible {
    border-color: var(--accent);
  }

  /* Det billede der aktuelt står på tur i rotationen får et accent-omrids, så
     mønstret stadig "ånder", selvom alle billeder er synlige på én gang. */
  .event-picture.featured {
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
    transform: scale(1.05);
  }

  .picture-name {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 0.5rem 0.4rem;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.75), rgba(0, 0, 0, 0));
    color: var(--fg);
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: 0.02em;
    text-align: center;
    text-shadow: 0 1px 6px rgba(0, 0, 0, 0.85);
    overflow-wrap: anywhere;
  }
</style>
