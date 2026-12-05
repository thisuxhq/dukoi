<script lang="ts">
import Icon from './Icon.svelte'

interface ShipItem {
  version: string
  date: string
  latest?: boolean
  title: string
  summary: string
  command?: string
  href?: string
}

const ships: ShipItem[] = [
  {
    version: 'v0.12.0',
    date: 'Dec 5',
    latest: true,
    title: 'Phone inspector, private access & update alerts',
    summary:
      'Inspect headers, replay requests, lock public links, and get notified for new APKs right on Android.',
    href: '/docs/logs#requests',
  },
  {
    version: 'v0.11.0',
    date: 'Dec 2',
    title: 'OAuth sign-in for the MCP server template',
    summary:
      'Approve Claude.ai, the Claude app and Claude Code with a 6-digit code in your logs. No password to set.',
    command: 'dukoi init mcp-server',
    href: '/docs/templates/mcp-server',
  },
  {
    version: 'v0.10.0',
    date: 'Nov 25',
    title: 'Local MCP server for AI agents',
    summary: '16 tools for Claude Desktop, Cursor and Claude Code over your paired key.',
    command: 'dukoi mcp install',
    href: '/docs/ai-agents',
  },
  {
    version: 'v0.9.0',
    date: 'Nov 25',
    title: 'HTTP request replay & zero-config auth',
    summary: 'Capture the last 100 requests in RAM and lock any public link behind a token.',
    command: 'dukoi expose --auth',
    href: '/docs/public-urls#private-access',
  },
  {
    version: 'v0.8.0',
    date: 'Nov 13',
    title: 'Away from home with Tailscale',
    summary:
      'Auto-follows your phone across Wi-Fi, hotspots and your tailnet with zero re-pairing.',
    href: '/docs/pairing',
  },
]

// Non-uniform stagger delays (tightening as items cascade in, never blocking clicks).
const staggers = ['40ms', '85ms', '120ms', '150ms', '175ms'] as const
const latest = ships[0]

let open = $state(false)
let copiedCmd = $state<string | null>(null)
let copyTimer: ReturnType<typeof setTimeout> | undefined
let triggerEl = $state<HTMLButtonElement | undefined>()
let closeEl = $state<HTMLButtonElement | undefined>()
let panelEl = $state<HTMLDivElement | undefined>()

// Pointer drag-to-dismiss state (rightward flick or drag past threshold).
let activePointer: number | null = null
let dragging = $state(false)
let startX = 0
let startY = 0
let startTime = 0
let lastDx = 0

function openDrawer() {
  open = true
  requestAnimationFrame(() => closeEl?.focus())
}

function closeDrawer() {
  if (panelEl) panelEl.style.transform = ''
  dragging = false
  activePointer = null
  open = false
  requestAnimationFrame(() => triggerEl?.focus())
}

function onKeydown(e: KeyboardEvent) {
  if (open && e.key === 'Escape') {
    e.preventDefault()
    closeDrawer()
  }
}

async function copyCommand(cmd: string) {
  await navigator.clipboard.writeText(cmd)
  copiedCmd = cmd
  clearTimeout(copyTimer)
  copyTimer = setTimeout(() => {
    copiedCmd = null
  }, 1600)
}

function onPointerDown(e: PointerEvent) {
  // Multi-touch protection + ignore non-primary buttons or interactive controls.
  if (!open || activePointer !== null || (e.pointerType === 'mouse' && e.button !== 0)) return
  if (e.pointerType === 'mouse') return // Keep desktop text selection crisp; swipe is for touch/pen.
  activePointer = e.pointerId
  startX = e.clientX
  startY = e.clientY
  startTime = performance.now()
  lastDx = 0
}

function onPointerMove(e: PointerEvent) {
  if (e.pointerId !== activePointer || !panelEl) return
  const dx = e.clientX - startX
  const dy = e.clientY - startY
  if (!dragging) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
      activePointer = null
      return
    }
    if (Math.abs(dx) < 8) return
    dragging = true
    panelEl.setPointerCapture(e.pointerId)
  }
  // Apply rubber-band damping when pulling past the natural left boundary (dx < 0).
  const offset = dx >= 0 ? dx : dx * 0.14
  lastDx = dx
  // Mutate transform directly on the panel (never a CSS variable on a parent).
  panelEl.style.transform = `translateX(${offset}px)`
}

function onPointerEnd(e: PointerEvent) {
  if (e.pointerId !== activePointer || !panelEl) return
  const wasDragging = dragging
  const elapsed = Math.max(1, performance.now() - startTime)
  const velocity = lastDx / elapsed // px per ms (Emil's threshold: > 0.11)
  const width = panelEl.offsetWidth || 468

  if (panelEl.hasPointerCapture(e.pointerId)) {
    panelEl.releasePointerCapture(e.pointerId)
  }
  activePointer = null
  dragging = false
  panelEl.style.transform = ''

  if (wasDragging && (lastDx >= width * 0.3 || velocity > 0.11)) {
    closeDrawer()
  }
}

/** Portal an overlay directly onto document.body so ancestor transforms/filters never trap position:fixed. */
function portal(node: HTMLElement) {
  document.body.appendChild(node)
  return {
    destroy() {
      node.remove()
    },
  }
}

// Lock scroll without horizontal layout shift by compensating for scrollbar width.
$effect(() => {
  if (!open) return
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
  const prevOverflow = document.body.style.overflow
  const prevPaddingRight = document.body.style.paddingRight
  document.body.style.overflow = 'hidden'
  if (scrollbarWidth > 0) {
    document.body.style.paddingRight = `${scrollbarWidth}px`
  }
  return () => {
    document.body.style.overflow = prevOverflow
    document.body.style.paddingRight = prevPaddingRight
  }
})
</script>

<svelte:window onkeydown={onKeydown} />

<button
  bind:this={triggerEl}
  type="button"
  onclick={openDrawer}
  aria-expanded={open}
  aria-controls="whats-new-drawer"
  aria-haspopup="dialog"
  data-md-skip
  class="whats-new-pill pressable inline-flex w-fit cursor-pointer items-center gap-2.5 rounded bg-night py-2 pr-3.5 pl-3 text-left hover:bg-[#1e1d24]"
>
  <span class="status-beacon relative size-[7px] shrink-0 rounded-full bg-tick" aria-hidden="true"></span>
  <span class="shrink-0 font-mono text-xs leading-4 font-medium text-log-note">{latest.version}</span>
  <span class="text-[13px] leading-[18px] font-medium text-log-text">What’s new in Dukoi</span>
  <span class="whats-new-arrow font-mono text-[13px] leading-4 text-prompt" aria-hidden="true">→</span>
</button>

<div
  use:portal
  data-md-skip
  data-state={open ? 'open' : 'closed'}
  inert={!open}
  aria-hidden={!open}
  class="whats-new-backdrop fixed inset-0 z-50 flex justify-end bg-ink/22"
  role="presentation"
  onclick={(e) => {
    if (e.target === e.currentTarget) closeDrawer()
  }}
>
  <div
    bind:this={panelEl}
    id="whats-new-drawer"
    role="dialog"
    tabindex="-1"
    aria-modal="true"
    aria-labelledby="whats-new-title"
    data-dragging={dragging}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerEnd}
    onpointercancel={onPointerEnd}
    class="whats-new-panel flex h-dvh w-full max-w-[468px] flex-col border-l border-night-raised bg-night text-white shadow-[-24px_0_64px_rgba(22,22,26,0.28)]"
  >
    <div class="flex shrink-0 items-center justify-between border-b border-night-raised px-6 pt-6 pb-5 sm:px-7">
      <div class="flex items-center gap-2.5">
        <h2 id="whats-new-title" class="font-display text-[22px] leading-[26px] font-medium tracking-[-0.02em] text-white">
          What’s new
        </h2>
        <span class="status-beacon relative size-[7px] shrink-0 rounded-full bg-tick" aria-hidden="true"></span>
        <span class="font-mono text-xs leading-4 text-log-time">{latest.version}</span>
      </div>
      <button
        bind:this={closeEl}
        type="button"
        onclick={closeDrawer}
        aria-label="Close What’s new"
        class="pressable grid size-8 shrink-0 cursor-pointer place-items-center rounded bg-night-raised text-night-muted hover:bg-night-high hover:text-white"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
      </button>
    </div>

    <div class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-6 py-5 sm:px-7">
      {#each ships as item, i (item.version)}
        <article
          style="--stagger: {staggers[i] ?? '180ms'}"
          class="whats-new-card flex flex-col gap-2.5 rounded bg-night-raised p-4 {item.latest
            ? 'border border-night-high'
            : ''}"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="font-mono text-xs leading-4 {item.latest ? 'font-semibold' : 'font-medium'} text-log-note">
                {item.version}
              </span>
              {#if item.latest}
                <span class="text-[11px] leading-[14px] font-medium tracking-[0.04em] text-tick">LATEST</span>
              {/if}
            </div>
            <span class="font-mono text-[11px] leading-[14px] text-log-time">{item.date}</span>
          </div>

          {#if item.href}
            <a
              href={item.href}
              onclick={closeDrawer}
              class="text-[15px] leading-5 font-semibold text-white transition-colors duration-150 hover:text-log-note"
            >
              {item.title}
            </a>
          {:else}
            <h3 class="text-[15px] leading-5 font-semibold text-white">{item.title}</h3>
          {/if}

          <p class="text-[13px] leading-[19px] text-night-muted">{item.summary}</p>

          {#if item.command}
            {@const cmd = item.command}
            {@const isCopied = copiedCmd === cmd}
            <button
              type="button"
              onclick={() => copyCommand(cmd)}
              aria-label={isCopied ? `Copied ${cmd}` : `Copy ${cmd}`}
              class="pressable-row flex w-full cursor-pointer items-center justify-between gap-2 rounded-[3px] bg-night px-2.5 py-2 text-left hover:bg-[#1c1b22] {isCopied
                ? 'shadow-[inset_0_0_0_1px_rgba(61,220,132,0.45)]'
                : ''}"
            >
              <code class="min-w-0 truncate font-mono text-xs leading-4 text-log-text"
                ><span class="text-log-time">$</span> {cmd}</code
              >
              <span class="grid size-4 shrink-0 place-items-center text-log-time">
                <span class="swap-item grid place-items-center" data-active={!isCopied}>
                  <Icon name="copy-01" class="size-3.5" />
                </span>
                <span class="swap-item grid place-items-center" data-active={isCopied}>
                  <Icon name="tick-02" class="size-3.5 text-tick" />
                </span>
              </span>
            </button>
          {/if}
        </article>
      {/each}
    </div>

    <div class="flex shrink-0 flex-col gap-2.5 border-t border-night-raised px-6 pt-[18px] pb-6 sm:px-7">
      <a
        href="/docs/releases"
        onclick={closeDrawer}
        class="pressable flex h-11 items-center justify-center rounded bg-violet text-sm leading-[18px] font-semibold text-white hover:bg-[#6e33e6]"
      >
        Read full changelog →
      </a>
      <button
        type="button"
        onclick={() => copyCommand('dukoi update')}
        class="pressable grid h-5 cursor-pointer place-items-center font-mono text-xs leading-4 text-log-time hover:text-night-muted"
      >
        <span class="swap-item flex items-center gap-1.5" data-active={copiedCmd !== 'dukoi update'}>
          <span>Update anytime:</span>
          <span class="text-night-muted">dukoi update</span>
        </span>
        <span class="swap-item text-tick" data-active={copiedCmd === 'dukoi update'}>
          Copied: dukoi update
        </span>
      </button>
    </div>
  </div>
</div>
