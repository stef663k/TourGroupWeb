<script lang="ts">
  import Seo from '$lib/components/Seo.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  function formatDate(iso: string | null): string | null {
    if (!iso) return null;
    const [y, m, d] = iso.split('-');
    return `${d}.${m}.${y}`;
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

<!-- Event pictures — one random picture per event, shuffled -->
{#if data.eventPictures.length > 0}
  <section class="event-pictures-section">
    <ul class="event-pictures">
      {#each data.eventPictures as picture (picture.id)}
        <li class="event-picture">
          <img
            src={picture.imageUrl}
            alt={picture.name}
            loading="lazy"
            decoding="async"
          />
          <div class="picture-overlay" aria-hidden="true"></div>
          <span class="picture-name picture-name-middle">{picture.name}</span>
          <span class="picture-name picture-name-bottom">{picture.name}</span>
        </li>
      {/each}
    </ul>
  </section>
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

  .event-pictures {
    list-style: none;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
    gap: clamp(0.75rem, 2vw, 1.25rem);
    width: 100%;
    max-width: var(--max-width);
    margin: 0 auto;
  }

  .event-picture {
    position: relative;
    overflow: hidden;
    border: 1px solid var(--line);
    border-radius: 0.5rem;
    aspect-ratio: 4 / 3;
    background: var(--bg-soft);
  }

  .event-picture img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* Dæmpende lag så navnet er læsbart ovenpå billedet. */
  .picture-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0.35) 0%,
      rgba(0, 0, 0, 0.25) 40%,
      rgba(0, 0, 0, 0.75) 100%
    );
    pointer-events: none;
  }

  .picture-name {
    position: absolute;
    left: 0;
    right: 0;
    padding-inline: 0.5rem;
    color: var(--fg);
    font-weight: 600;
    letter-spacing: 0.02em;
    text-align: center;
    text-shadow: 0 1px 6px rgba(0, 0, 0, 0.85);
    overflow-wrap: anywhere;
  }

  .picture-name-middle {
    top: 50%;
    transform: translateY(-50%);
    font-size: clamp(1rem, 2.5vw, 1.25rem);
  }

  .picture-name-bottom {
    bottom: 0.6rem;
    font-size: 0.8125rem;
    font-weight: 500;
    color: #cccccc;
  }
</style>
