<script lang="ts">
// The 45 second intro made in video/ with Remotion. It plays muted with captions while on screen,
// and "Play with sound" starts it again from the top with the voiceover.
let video: HTMLVideoElement | undefined = $state()
let withSound = $state(false)

$effect(() => {
  if (!video) return
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  const el = video
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (withSound || reduceMotion) return
      if (entry?.isIntersecting) el.play().catch(() => {})
      else el.pause()
    },
    { threshold: 0.4 },
  )
  observer.observe(el)
  return () => observer.disconnect()
})

function playWithSound() {
  if (!video) return
  withSound = true
  video.loop = false
  video.muted = false
  video.currentTime = 0
  // The voiceover carries the words now, so hide the captions.
  for (const track of video.textTracks) track.mode = 'hidden'
  video.play().catch(() => {})
}
</script>

<div class="demo-video flex flex-col gap-3 lg:relative lg:block">
  <video
    bind:this={video}
    class="block aspect-video w-full bg-card"
    src="/video/dukoi.mp4"
    poster="/video/dukoi-poster.jpg"
    muted
    loop
    playsinline
    preload="metadata"
    controls={withSound}
    aria-label="A 45 second video: deploy an app to an old Android phone with Dukoi"
  >
    <track kind="captions" src="/video/dukoi.vtt" srclang="en" label="English" default />
  </video>
  {#if !withSound}
    <button
      type="button"
      onclick={playWithSound}
      class="pressable flex h-12 w-fit cursor-pointer items-center rounded bg-night px-5 text-[15px] font-medium text-white hover:bg-night-raised lg:absolute lg:bottom-6 lg:left-6 lg:px-6"
    >
      Play with sound
    </button>
  {/if}
</div>

<style>
  /* Captions in the site's type, so they read as part of the page */
  .demo-video video::cue {
    font-family: Inter, system-ui, sans-serif;
    font-size: 0.9em;
    color: #fff;
    background: rgb(22 22 26 / 0.78);
  }
</style>
