<script lang="ts">
  import Seo from '$lib/components/Seo.svelte';
  import EventModal from '$lib/components/EventModal.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  // How often the homepage picture changes. 10 seconds is long enough to
  // read the event name, short enough to feel like a living highlight.
  const ROTATE_MS = 10_000;

  let showModal = $state(false);

  // The server built a shuffled rotation cycle of events (one random image
  // per event). The homepage walks the cycle and starts over at the end, so
  // every event gets a turn before the cycle repeats.
  let cycle = $derived(data.cycle);
  let index = $state(0);

  let current = $derived(cycle.length > 0 ? cycle[index % cycle.length] : null);

  // Rotate the picture on an interval. The timer only runs while the modal is
  // closed, so the event a visitor is reading never changes underneath them.
  $effect(() => {
    if (cycle.length <= 1 || showModal) return;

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

<!-- Event picture — one random picture at a time, rotates, opens the event modal -->
{#if current}
  <section class="event-picture-section">
    <button
      type="button"
      class="event-picture"
      aria-haspopup="dialog"
      aria-expanded={showModal}
      aria-label="More about {current.event.name}"
      onclick={() => (showModal = true)}
    >
      <img
        src={current.image.url}
        alt={current.event.name}
        loading="lazy"
        decoding="async"
      />
      <span class="picture-name">{current.event.name}</span>
    </button>
  </section>

  {#if showModal}
    <EventModal
      event={current.event}
      owner={false}
      artists={data.artists}
      onclose={() => (showModal = false)}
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

  .event-picture-section {
    padding-top: 0;
  }

  .event-picture {
    position: relative;
    display: block;
    overflow: hidden;
    width: 100%;
    max-width: var(--content-width);
    margin: 0 auto;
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

  .event-picture img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .picture-name {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 0.6rem 0.5rem;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.75), rgba(0, 0, 0, 0));
    color: var(--fg);
    font-size: 0.875rem;
    font-weight: 500;
    letter-spacing: 0.02em;
    text-align: center;
    text-shadow: 0 1px 6px rgba(0, 0, 0, 0.85);
    overflow-wrap: anywhere;
  }
</style>
