<script lang="ts">
import Header from '#lib/components/docs/Header.svelte'
import Note from '#lib/components/docs/Note.svelte'
import Section from '#lib/components/docs/Section.svelte'
import Terminal from '#lib/components/docs/Terminal.svelte'

const kinds: [string, string, string][] = [
  ['Local URL', 'http://192.168.0.112:3000', 'Your Wi-Fi only'],
  ['Quick link', 'https://shy-river-42.trycloudflare.com', 'Anywhere, but it can change'],
  ['Your domain', 'https://api.example.com', 'Anywhere, and it never changes'],
]
</script>

<Header
  title="Public URLs"
  lead="Every app gets a Wi-Fi URL when it deploys. One command adds a public HTTPS URL, with no port forwarding or router setup."
/>

<Section id="kinds" title="Three kinds of URL">
  <dl class="flex flex-col gap-px bg-divider">
    {#each kinds as [kind, url, reach] (kind)}
      <div class="flex flex-col gap-1 bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:gap-6 lg:px-5">
        <dt class="text-[15px] font-medium sm:w-28 sm:shrink-0">{kind}</dt>
        <dd class="min-w-0 flex-1 truncate font-mono text-[13px] text-violet">{url}</dd>
        <dd class="text-sm text-muted sm:w-52 sm:shrink-0 sm:text-right">{reach}</dd>
      </div>
    {/each}
  </dl>
</Section>

<Section id="quick-link" title="Get a quick link">
  <Terminal
    command="dukoi expose"
    output={`
Asking Cloudflare for a public URL…
✓ hono-api is public

  Public  https://shy-river-42.trycloudflare.com`}
  />
  <p>It takes a few seconds and needs no account. The phone opens an outbound tunnel to Cloudflare, so it works behind CGNAT and home routers that block incoming connections.</p>
  <p>Quick links are good for demos, testing and webhooks you can update. The URL stays the same if the Dukoi agent restarts. It changes if the tunnel itself restarts, for example after the phone reboots, and <code>dukoi ps</code> always shows the current one.</p>
</Section>

<Section id="private-access" title="Protect a public link">
  <Terminal
    command="dukoi expose --auth"
    output={`
Asking Cloudflare for a public URL…
✓ hono-api is public (private access on)

  Public   https://shy-river-42.trycloudflare.com
  Sign in  https://shy-river-42.trycloudflare.com/_dukoi/auth?token=dk_...
  Token    dk_...`}
  />
  <p>A public URL is open to anyone who has the link. Add <code>--auth</code> to gate HTTP and WebSocket traffic in Dukoi’s proxy with no changes to your app. It works with quick links and custom domains (<code>dukoi expose --domain notes.example.com --auth</code>).</p>
  <ul class="list">
    <li><strong>In a browser:</strong> open the one-click sign-in link, or paste the token into the built-in sign-in page. Dukoi sets a signed 7-day cookie.</li>
    <li><strong>From scripts or APIs:</strong> pass <code>Authorization: Bearer &lt;token&gt;</code> or <code>X-Dukoi-Token: &lt;token&gt;</code>. Dukoi strips its own headers before forwarding to your app.</li>
    <li><code>dukoi expose --rotate</code> generates a new token and signs out every browser session.</li>
    <li><code>dukoi expose --no-auth</code> turns private access off while keeping the public URL live.</li>
    <li>You can also turn private access on, copy the sign-in link or token, and rotate it in the dashboard or on the phone.</li>
  </ul>
</Section>

<Section id="off" title="Turn it off">
  <Terminal command="dukoi expose --off" />
  <p>The app goes back to Wi-Fi only (and private access turns off). You can also change it on the phone: open the app and tap the edit icon next to its public link.</p>
</Section>

<Note title="Want a URL that never changes?" icon="globe-02">
  Put the app on your own domain. See <a href="/docs/custom-domains">Custom domains</a>.
</Note>
