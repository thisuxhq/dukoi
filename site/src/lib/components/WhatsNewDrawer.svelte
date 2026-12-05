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

const latest = ships[0]

let open = $state(false)
let copiedCmd = $state<string | null>(null)
let copyTimer: ReturnType<typeof setTimeout> | undefined
let triggerEl = $state<HTMLButtonElement | undefined>()
let closeEl = $state<HTMLButtonElement | undefined>()

function openDrawer() {
  open = true
  requestAnimationFrame(() => closeEl?.focus())
}

function closeDrawer() {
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

/** Portal an overlay directly onto document.body so ancestor transforms/filters never trap position:fixed. */
function portal(node: HTMLElement) {
  document.body.appendChild(node)
  return {
    destroy() {
      node.remove()
    },
  }
}

$effect(() => {
  if (!open) return
  const prev = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  return () => {
    document.body.style.overflow = prev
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
  class="whats-new-pill pressable group inline-flex w-fit cursor-pointer items-center gap-2.5 rounded bg-night py-2 pr-3.5 pl-3 text-left hover:bg-[#1e1d24]"
>
  <span class="status-beacon relative size-[7px] shrink-0 rounded-full bg-tick" aria-hidden="true"></span>
  <span class="shrink-0 font-mono text-xs leading-4 font-medium text-log-note">{latest.version}</span>
  <span class="text-[13px] leading-[18px] font-medium text-log-text">What’s new in Dukoi</span>
  <span class="whats-new-arrow font-mono text-[13px] leading-4 text-prompt transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true">→</span>
</button>

{#if open}
  <div
    use:portal
    data-md-skip
    class="whats-new-backdrop fixed inset-0 z-50 flex justify-end bg-ink/20"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) closeDrawer()
    }}
  >
    <div
      id="whats-new-drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-new-title"
      class="whats-new-panel flex h-dvh w-full max-w-[468px] flex-col border-l border-night-raised bg-night text-white shadow-[-24px_0_64px_rgba(22,22,26,0.28)]"
    >
      <div class="flex shrink-0 items-center justify-between border-b border-night-raised px-6 pt-6 pb-5 sm:px-7">
        <div class="flex items-center gap-2.5">
          <h2 id="whats-new-title" class="font-display text-[22px] leading-[26px] font-medium tracking-[-0.02em] text-white">
            What’s new
          </h2>
          <span class="size-[7px] shrink-0 rounded-full bg-tick" aria-hidden="true"></span>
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

      <div class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-6 py-5 sm:px-7">
        {#each ships as item (item.version)}
          <article
            class="flex flex-col gap-2.5 rounded bg-night-raised p-4 {item.latest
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
                class="text-[15px] leading-5 font-semibold text-white hover:text-log-note"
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
                class="pressable-row flex w-full cursor-pointer items-center justify-between gap-2 rounded-[3px] bg-night px-2.5 py-2 text-left hover:bg-[#1c1b22]"
              >
                <code class="min-w-0 truncate font-mono text-xs leading-4 text-log-text"
                  ><span class="text-log-time">$</span> {cmd}</code
                >
                <span class="grid shrink-0 place-items-center text-log-time">
                  {#if isCopied}
                    <Icon name="tick-02" class="size-3.5 text-tick" />
                  {:else}
                    <Icon name="copy-01" class="size-3.5" />
                  {/if}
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
          class="flex cursor-pointer items-center justify-center gap-1.5 font-mono text-xs leading-4 text-log-time hover:text-night-muted"
        >
          {#if copiedCmd === 'dukoi update'}
            <span class="text-tick">Copied: dukoi update</span>
          {:else}
            <span>Update anytime:</span>
            <span class="text-night-muted">dukoi update</span>
          {/if}
        </button>
      </div>
    </div>
  </div>
{/if}
