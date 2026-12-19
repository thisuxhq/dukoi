# Decisions

This doc is the decision log. It records what we decided, why we decided it, and what's still open.

**How to use it:** when you make a choice that's hard to undo or that someone will ask "why?" about, add an entry. Keep it short. To change a decision, add a new entry that replaces the old one. Don't edit history.

### Entry template

```md
### D-000: Title
- **Status:** Proposed | Decided | Replaced by D-xxx
- **Date:** YYYY-MM-DD
- **Decision:** One sentence.
- **Why:** One to three sentences.
- **Trade-off:** What we give up.
```

---

## Decided (from the PRD)

### D-001: Bundle Node and cloudflared as native libraries
- **Status:** Decided
- **Date:** 2026-11-10
- **Decision:** Ship binaries as `lib*.so` in `jniLibs/arm64-v8a` with `extractNativeLibs="true"`, and run them from `nativeLibraryDir`.
- **Why:** Android 10 and newer block running binaries from app data. Native libraries are the allowed path.
- **Trade-off:** A larger APK, and arm64 only.

### D-002: Foreground service of type `specialUse`
- **Status:** Decided
- **Date:** 2026-11-10
- **Decision:** All work runs under one foreground service with a persistent notification.
- **Why:** It's the strongest protection Android gives against background kills, and it fits Android 14 and 15 service type rules.
- **Trade-off:** A notification that's always showing, and Play Store review of `specialUse` later.

### D-003: Starters use Hono and `node:sqlite`
- **Status:** Decided
- **Date:** 2026-11-10
- **Decision:** Starters use Hono with `@hono/node-server`, and Node's built-in SQLite.
- **Why:** No native modules, so they install on a phone with no compiler.
- **Trade-off:** No ORMs, and no Express-only middleware.

### D-004: Distribute through GitHub and F-Droid first
- **Status:** Decided
- **Date:** 2026-11-10
- **Decision:** No Play Store in phase 1.
- **Why:** Avoids Play policy risk on long-running services and bundled binaries while we iterate.
- **Trade-off:** Harder installs for less technical users.

### D-005: Admin API never goes through a tunnel
- **Status:** Decided
- **Date:** 2026-11-10
- **Decision:** Tunnels map only to app ports.
- **Why:** Control of the phone must never be reachable from the internet.
- **Trade-off:** No remote admin from outside Wi-Fi until the relay arrives.

### D-006: Telemetry is opt-in
- **Status:** Decided
- **Date:** 2026-11-10
- **Decision:** It's off by default and never includes code, logs or secrets.
- **Why:** Trust matters more than data.
- **Trade-off:** Metrics come from a smaller sample.

### D-007: Node.js 24 LTS, not Node 22
- **Status:** Decided
- **Date:** 2026-11-10
- **Decision:** Bundle Node.js 24 LTS. This replaces the PRD's Node 22.
- **Why:** Node 22 reaches end of life in April 2027, and Node 24 is the current LTS. `node:sqlite` works in both.
- **Trade-off:** None for phase 1. Our apps don't depend on anything specific to Node 22.

### D-008: Build Node for Android from the official source
- **Status:** Decided
- **Date:** 2026-11-10
- **Decision:** Build Node from the official nodejs.org source, checked against its SHA-256 list, once per Node version. Publish the result as a GitHub Release, and have builds fetch it (`scripts/fetch-node.sh`). Don't use community prebuilt binaries.
- **Why:** Node.js publishes no Android builds. Community builds come from unknown publishers, and this binary runs everyone's apps.
- **Trade-off:** A build takes about an hour, so we do it only when upgrading Node, and Node security updates are on us. It runs in a Linux container, because Node's Makefile passes GNU linker flags that macOS rejects. Everyday builds fetch the release in seconds.

---

## Proposed (in these docs, not yet confirmed)

### D-101: Agent and process manager in Kotlin inside the service
- **Status:** Replaced by D-107
- **Date:** 2026-11-10
- **Decision:** Write the admin API and supervisor in Kotlin (Ktor), not as a Node process.
- **Why:** Android protects the service. A Node supervisor could itself be killed as a phantom process, leaving nothing to restart apps.
- **Trade-off:** Two languages in the project, Kotlin and TypeScript.

### D-102: CLI in TypeScript on npm
- **Status:** Superseded by D-113
- **Date:** 2026-11-10
- **Decision:** Publish `dukoi` on npm so `dukoi` works.
- **Why:** Users already have Node, and it shares types with the dashboard.
- **Trade-off:** Needs Node on the computer. A single binary could come later.

### D-103: Dashboard served locally by the CLI
- **Status:** Decided (replaces "a static SvelteKit app with shadcn-svelte")
- **Date:** 2026-11-11
- **Decision:** `dukoi dashboard` starts a SvelteKit 3 server (adapter-node) on `127.0.0.1`. Its remote functions call the phone with the CLI's own key: `query.live` for app status and logs, `command` for start, stop, restart and rollback. Small hand-written components and Hugeicons, no shadcn-svelte.
- **Why:** Keeps the admin API private, with no hosting needed. The key stays on the server side and never reaches the browser, and there's no second pairing. Remote functions replace a hand-written proxy. The design is flat and custom, so a component library would mostly be restyled.
- **Trade-off:** No dashboard from your phone's browser or away from home in phase 1. Remote functions are experimental in SvelteKit 3, so upgrades may need changes.

### D-104: Signed requests and responses, no TLS in phase 1
- **Status:** Decided (replaces "Ed25519 keys over TLS with a pinned certificate")
- **Date:** 2026-11-11
- **Decision:** The CLI signs every admin request with its Ed25519 key, plus a timestamp and nonce. The phone signs its JSON responses with its own Ed25519 key, which the CLI pinned at pairing. Plain HTTP on the LAN. Code: `shared/src/signing.ts`.
- **Why:** It stops fake phones, tampering and replays as well as TLS with a pinned certificate would, with no certificate generation on the phone and one small file of shared code.
- **Trade-off:** Traffic on the Wi-Fi isn't encrypted, so others on the same network can read app code being uploaded and log lines. Secrets (`dukoi env`) must be encrypted to the phone's key before they're sent. Add TLS or Noise later if that's not enough.

### D-105: Build on the computer, install on the phone
- **Status:** Proposed
- **Date:** 2026-11-10
- **Decision:** If there's a `build` script, the CLI runs it before packing. The phone only runs `npm ci`.
- **Why:** Phones are slow at builds, and computers are fast.
- **Trade-off:** The build output must not depend on the computer's OS.

### D-106: Repo tooling
- **Status:** Decided
- **Date:** 2026-11-10
- **Decision:** Bun for installs, workspaces, tests and bundling, plus Biome, for JS and TS. Gradle with Kotlin DSL, ktlint and JUnit for Android.
- **Why:** One fast tool for installing, testing and bundling, with little config.
- **Trade-off:** The agent runs on Node, not Bun, on the phone, so its code can't use Bun-only APIs. Contributors used to ESLint or Prettier have to adjust.

---

### D-107: Agent in TypeScript on the bundled Node, kept alive by Kotlin
- **Status:** Decided
- **Date:** 2026-11-11
- **Decision:** The Kotlin foreground service keeps exactly one process alive: the agent, a TypeScript program running on our bundled Node. The agent runs the admin API and the process manager for apps. Kotlin handles the setup checklist, pairing approval, Wi-Fi discovery (NSD) and the notification.
- **Why:** The agent and CLI share one language and one copy of the protocol code. Node already has crypto, HTTP, streams and zlib. The survival spike showed a Kotlin service brings a crashed or killed Node process back in about a second.
- **Trade-off:** If the agent restarts, admin commands pause for a second. The agent must restore running apps on start and clear any orphaned app processes.

### D-108: Install dependencies on the computer
- **Status:** Decided
- **Date:** 2026-11-11
- **Decision:** `dukoi deploy` runs `npm install --omit=dev` on the computer and uploads the app with its `node_modules`. The phone never runs npm.
- **Why:** The phone needs no npm, registry access or compiler. Native modules are caught on the computer, before upload, with a clear error.
- **Trade-off:** Uploads are bigger, and packages with platform-specific binaries won't work. Phase 1 doesn't support those anyway.

### D-109: Custom domains through one named tunnel per phone, DNS through the login token
- **Status:** Decided
- **Date:** 2026-11-11
- **Decision:** `dukoi expose --domain` (or the phone app's Public link sheet) connects the phone to the user's own Cloudflare account with `cloudflared tunnel login`. The certificate is saved on the phone. The phone then makes one named tunnel for itself and serves every app's hostname from it. DNS records are created, replaced and deleted through Cloudflare's API with the token inside that certificate, and Dukoi only replaces or deletes records it made (comment "Dukoi").
- **Why:** The URL never changes across restarts, reinstalls and reboots. The login runs where the person already is (the computer's browser, or an in-app tab on the phone), and the certificate never leaves the phone. Managing DNS through the API means `--off` cleans up after itself and Dukoi never overwrites someone else's record.
- **Trade-off:** It needs a domain on Cloudflare. Each login creates one API token in the user's account, and Cloudflare allows 50, so a full account has to delete old tokens first. Adding or removing a hostname restarts the phone's tunnel (about 2 seconds for that phone's other public apps).

### D-110: Landing page as a static SvelteKit site in the repo
- **Status:** Decided
- **Date:** 2026-11-11
- **Decision:** `site/` is a SvelteKit 3 app built with adapter-static: every page is prerendered to plain HTML, with the phone app's v4 design, square corners, Hugeicons solid-rounded copied into the repo and the app's own fonts and illustration.
- **Why:** Same stack and design tokens as the dashboard, no server to run, and any static host works (Cloudflare Pages, GitHub Pages).
- **Trade-off:** The page's Get the APK and `dukoi` steps only work once the APK and the npm package are published. Hosting is D-112.

### D-111: The product is called Dukoi
- **Status:** Decided
- **Date:** 2026-11-11
- **Decision:** DroidHost is renamed Dukoi everywhere: the command (`dukoi`), the npm packages (`@dukoi/*`), the Android app ID (`com.thisux.dukoi`), the config folder (`~/.config/dukoi`), the `DUKOI_*` environment variables, `dukoi.json`, mDNS (`_dukoi._tcp`) and the repo (`thisuxhq/dukoi`). `spikes/` keeps the old name.
- **Why:** We own dukoi.com, and the name isn't tied to Android, so it still fits if Dukoi runs on more than phones.
- **Trade-off:** The new app ID makes it a different app, so phones with DroidHost installed need the new APK and a fresh pairing. The CLI moves an old `~/.config/droidhost` folder to `~/.config/dukoi` on first run and still reads an old `droidhost.json`. Release downloads in `scripts/` need the GitHub repo renamed to `thisuxhq/dukoi`.

### D-112: The site runs on Cloudflare Workers at dukoi.com
- **Status:** Decided
- **Date:** 2026-11-11
- **Decision:** `site/wrangler.jsonc` serves the static build as Workers static assets on the custom domains `dukoi.com` and `www.dukoi.com`. A small worker (`site/worker.ts`) sends `www.dukoi.com` to `dukoi.com` with a 301. Deploy with `bun run --filter @dukoi/site deploy`.
- **Why:** The domain is already on Cloudflare, custom domains need no manual DNS or certificates, and the www redirect lives in the repo instead of a dashboard rule.
- **Trade-off:** Every request runs the worker first, which counts against the Workers request quota (100,000 a day on the free plan).

### D-113: Install the CLI with one line from dukoi.com
- **Status:** Decided
- **Date:** 2026-11-11
- **Decision:** `curl -fsSL https://dukoi.com/install | sh` (macOS, Linux) and `irm https://dukoi.com/install.ps1 | iex` (Windows) install the CLI as one Bun program per platform, built by `bun build --compile` in `scripts/build-cli.ts`. Everything goes in `~/.dukoi`: `bin/dukoi`, the dashboard and the templates. The script checks the download against `SHA256SUMS`, adds `~/.dukoi/bin` to PATH, never uses sudo, and updates when run again. The archives live in the `dukoi-downloads` R2 bucket, uploaded by `scripts/publish-release.sh` and served at `dukoi.com/download/` by the site's worker (see D-115). The docs use plain `dukoi <command>` instead of `npx dukoi`.
- **Why:** One line works on a computer without Node, so static sites deploy with nothing else installed, and `dukoi` starts at once instead of downloading on every run like `npx`. The repo is private, so GitHub Releases can't serve the downloads, and at 24 to 40 MB they're over the 25 MB limit for static assets.
- **Trade-off:** We build and publish five archives per release. Node apps still need Node on the computer, because `dukoi deploy` runs `npm install` there (D-108). `dukoi dashboard` runs its server through the CLI's own Bun (`BUN_BE_BUN=1`) instead of Node. The CLI isn't on npm yet, so there's no `npx dukoi`.

### D-114: Apache License 2.0
- **Status:** Decided
- **Date:** 2026-11-11
- **Decision:** Dukoi is released under the Apache License 2.0, copyright THISUX Private Limited. `LICENSE` holds the license text and `NOTICE` lists what the APK and CLI bundle (Node.js, cloudflared, Bun). Contributions come in under the same license.
- **Why:** It's the license people and companies adopt without a legal review, and unlike MIT it includes a patent grant from every contributor. It matches cloudflared, which the APK bundles.
- **Trade-off:** Anyone can run a hosted copy of Dukoi without sharing changes, which AGPL would have prevented. We rely on the hosted parts (relay, hosted dashboard, backups) being hard to run, as `mission.md` says.

### D-115: One release command for the app, CLI and site
- **Status:** Decided
- **Date:** 2026-11-11
- **Decision:** `scripts/release.sh <version>` releases everything at one version, read from `shared/src/version.ts`. It runs the checks, builds a signed APK and the CLI archives, tags `v<version>` on `main`, uploads the downloads to R2 in `<version>/` and `latest/`, deploys dukoi.com and creates the GitHub release. The APK is served at `dukoi.com/download/dukoi.apk`. Every admin API answer carries the phone's `PROTOCOL_VERSION`, and the CLI says which side to update when they differ. See `docs/releasing.md`.
- **Why:** One version means `dukoi --version` and the phone app always match. The repo is private, so GitHub Releases can't be the public download, and dukoi.com already serves the CLI. One command makes a release hard to get half right.
- **Trade-off:** Releases run on a laptop that has the release key, the Android SDK and the Cloudflare login, until we move them to GitHub Actions (D-116). Losing the release key would stop every phone from updating.

### D-116: Merging a new changelog version to main releases it
- **Status:** Decided
- **Date:** 2026-11-12
- **Decision:** `.github/workflows/release.yml` runs on every push to `main` that changes `CHANGELOG.md`. It reads the newest `## [x.y.z]` section, and if `vx.y.z` isn't tagged yet, it runs `scripts/release.sh x.y.z` on a macOS runner. The release key, its password and a Cloudflare API token are repository secrets. It can also be started by hand from the Actions tab.
- **Why:** Releasing needed a laptop with the key, the Android SDK, `wrangler login` and someone to type the password. Now the changelog PR is the release: merge it and the rest happens. The workflow calls the same script as a laptop release, so there's still one way to release.
- **Trade-off:** The release key lives in GitHub secrets as well as the password manager, so anyone who can change workflows on `main` could use it. macOS runners cost more minutes than Linux, but the macOS CLI binaries need `codesign`. If a release fails after the tag is pushed, rerunning the workflow does nothing, because the tag exists. Finish it by hand with the steps in `docs/releasing.md`.

### D-117: One agent skill, installed with the CLI and listed on skills.sh
- **Status:** Decided
- **Date:** 2026-11-12
- **Decision:** `skills/dukoi/SKILL.md` teaches coding agents what runs on the phone, the rules for an app that deploys first time, every command and its error codes. The CLI archive ships it in `~/.dukoi/skills`, and the install scripts run `dukoi skill --quiet`, which copies it into the skills folder of each agent whose home folder exists (Claude Code, Codex, Cursor, Gemini CLI, OpenCode, and `~/.agents`). `dukoi skill --off` removes it. The same file is installable from the public repo with `npx skills add thisuxhq/dukoi`, which is how it gets listed on skills.sh, and the site serves it at `dukoi.com/skill.md`.
- **Why:** People increasingly ask an agent to build the app. An agent that knows to listen on `PORT`, keep data in `DATA_DIR` and avoid native modules gets a working URL on the first deploy instead of three. Installing it with the CLI means nobody has to know skills exist, and the skill always matches the CLI version.
- **Trade-off:** The installer writes into other tools' folders without asking. It only touches agents that are already installed, only the `dukoi` folder, and never fails the install. Copies don't update themselves: running the install line again does. The list of agent folders is ours to keep up to date.

### D-118: Benchmarks from `dukoi bench`, grouped by phone model on dukoi.com
- **Status:** Decided
- **Date:** 2026-11-13
- **Decision:** `dukoi bench` deploys a fixed bench app and measures it on Wi-Fi, through the tunnel and after 10 minutes of load, with a load generator built into the CLI. The phone app writes the battery reading to a file the agent reads. With `--share`, the phone signs the result with its pairing key and sends it to `POST /api/bench` on the dukoi.com Worker, stored in D1 and shown as medians by phone model on `/bench`. The landing page shows only lab numbers, kept in the repo. See `docs/benchmarks.md`.
- **Why:** "A phone as a server" sounds like a toy until people see a real number. Anyone can repeat a run with one command, so the numbers are hard to doubt, and a page per model answers "is my phone good enough?"
- **Trade-off:** It's the first time dukoi.com stores data people send, so we run a database and handle fake results with medians and limits. Results depend on home internet as much as the phone. Mission.md says not to chase benchmark bragging, so these numbers build trust and never become a goal.

### D-119: `dukoi update` runs the install script again
- **Status:** Decided
- **Date:** 2026-11-13
- **Decision:** `dukoi update` reads the latest version from `dukoi.com/download/VERSION`, which `scripts/release.sh` writes and `scripts/publish-release.sh` uploads last. If it's newer than the running CLI, it downloads the install script for this platform and runs it with `DUKOI_INSTALL` set to the folder the CLI runs from. On Windows it first moves the running `dukoi.exe` to `~/.dukoi/dukoi-old.exe`, because Windows can't replace a running program, and deletes it on the next update. A CLI not installed by the script, such as `bun run cli`, refuses. The `CLI_OUTDATED` error now says to run it.
- **Why:** "Run the install line again" is hard to remember and differs on Windows. Reusing the install script keeps one path for checksums, the dashboard, the templates and the agent skill, so an update can't install anything a fresh install wouldn't.
- **Trade-off:** It downloads and runs a script from dukoi.com, as the first install did, so it trusts the site the same way. It only updates the computer: the phone app still needs a new APK. CLIs before 0.5.0 don't have the command, so they update with the install line once.

### D-120: Redis on the phone is Valkey
- **Status:** Decided
- **Date:** 2026-11-13
- **Decision:** "Redis" in Dukoi runs Valkey 9.1, built for Android arm64 with the NDK (`scripts/build-valkey-android.sh`), published as the `valkey-9.1.3-android-arm64` GitHub Release and shipped in the APK as `libvalkey.so`. The UI calls it Redis and says it's Valkey in small print. Apps get `REDIS_URL`.
- **Why:** Redis 8 is AGPL/SSPL. Shipping it inside the APK means publishing its source next to ours and carrying those licences. Valkey is BSD, made from Redis 7.2 by the Linux Foundation, and speaks the same protocol, so every Redis client and command people know works.
- **Trade-off:** We don't get features only in Redis 8. Android's C library has no `pthread_cancel`, so our build stubs it; Valkey only needs it for crash reports and extra I/O threads, which we leave off.

### D-121: Postgres on the phone is PGlite behind a password check
- **Status:** Decided
- **Date:** 2026-11-13
- **Decision:** "Postgres" runs PGlite (Postgres 18 in WebAssembly) on the Node we already ship, as `postgres.mjs`. PGlite has no logins, so `postgres.mjs` asks for the password with Postgres's own plain-password exchange before handing a connection to PGlite's handler. PGlite's socket server never listens itself. Apps get `DATABASE_URL`.
- **Why:** Native Postgres needs System V shared memory, which Android doesn't have, and patching it is a long build to maintain. PGlite needs no native build and real Postgres clients (`pg`, `psql`) connect to it. Several connections work at once; PGlite runs their queries one at a time.
- **Trade-off:** About 400 MB of memory while running, and one query at a time, so it suits small apps, not heavy write loads. Its first start takes several seconds on an old phone. We use PGlite's connection handler without its listener, so the version is pinned and a test covers it.

### D-122: Every database has a password, and Wi-Fi access is off by default
- **Status:** Decided
- **Date:** 2026-11-13
- **Decision:** The agent makes a password for every database, even one only the phone's apps use. Connected apps get the full URL as a setting. Turning on Wi-Fi access makes the database listen on every address with the same password. Databases never go through a tunnel. See `docs/databases.md`.
- **Why:** Every Android app on the phone can reach `127.0.0.1`, so a database without a password isn't private. Off by default keeps Safe by default; on is one tick for people who want to reach it from their laptop.
- **Trade-off:** Passwords cross the Wi-Fi in plain text, as Redis `AUTH` and Postgres's plain password do. The dashboard and the Wi-Fi option say to use it on a trusted network.

### D-123: The CLI finds a paired phone by its key, on Wi-Fi or Tailscale
- **Status:** Decided
- **Date:** 2026-11-13
- **Decision:** A paired phone keeps a list of addresses it has answered on. Every command tries them at once, then searches mDNS and the computer's tailnet (`tailscale status --json`), and uses the first address where `/info` returns the pinned key. Remote access is Tailscale, installed by the user on both devices; Dukoi doesn't bundle it. App URLs are rewritten to the address that worked. See `docs/networking.md`.
- **Why:** Phones change address all the time (DHCP, hotspots, leaving home), and a stale address meant a 15-second timeout and a wrong "same Wi-Fi" hint. The key already proves which phone answers, so moving to a new address is safe. Reading Tailscale from the computer needs no change to the phone app.
- **Trade-off:** A command against a phone that moved waits up to about 5 seconds while it searches. Bundling Tailscale in the APK (tsnet) would remove the second app but adds a large binary and login keys to manage; we'll revisit if people ask.

### D-124: HTTP request inspector and replay in the stable-port proxy
- **Status:** Decided
- **Date:** 2026-11-25
- **Decision:** Each app's `StablePort` keeps the last 100 HTTP requests in memory (request and response bodies capped at 64 KB each, zero disk writes). Paired computers can stream summaries, inspect redacted details (`dukoi inspect`) and re-send a captured request to the live release (`dukoi replay`), both from the CLI and the dashboard's Requests tab.
- **Why:** Every request already flows through `StablePort`, so capturing traffic needs no middleware or setup in user apps and makes debugging webhooks and APIs effortless. Keeping only 100 entries in RAM protects phone flash and memory, while redacting sensitive headers (`authorization`, `cookie`, `*-signature`, `*-token`, `*-key`) in API responses keeps secrets off the wire even though the phone keeps raw request headers in memory for replay.
- **Trade-off:** Requests are lost when the agent restarts, and requests with bodies over 64 KB cannot be replayed because their body was truncated.

### D-125: Zero-config private access in the stable-port proxy (`dukoi expose --auth`)
- **Status:** Decided
- **Date:** 2026-11-25
- **Decision:** Turning on private access (`dukoi expose --auth`, or in the dashboard) generates a 192-bit `dk_*` access token stored on the phone and enforced by `StablePort` before forwarding HTTP or WebSocket traffic. Browsers sign in once through `/_dukoi/auth` (via the one-click link or built-in form) to receive an HMAC-signed 7-day `HttpOnly` cookie; API clients pass `Authorization: Bearer <token>` or `X-Dukoi-Token`.
- **Why:** Personal tools like `file-drop`, `notes-api` and internal dashboards shouldn't sit open on the internet, yet wiring login into a weekend app adds friction. Enforcing auth in `StablePort` works for any Node or static app with zero code changes, strips Dukoi's own credentials before forwarding upstream, skips `RequestLog` on `/_dukoi/auth`, and lets `--rotate` invalidate every cookie at once.
- **Trade-off:** It's a single shared access token per app, not multi-user accounts or OAuth. Apps that need per-user logins still implement their own.

### D-126: Local MCP server via `dukoi mcp`
- **Status:** Decided
- **Date:** 2026-11-25
- **Decision:** `dukoi mcp` runs a local Model Context Protocol (MCP) server over stdio in the CLI with zero new dependencies, reusing this computer's paired Ed25519 key over Wi-Fi or Tailscale. `dukoi mcp install` registers it in installed MCP clients (Claude Desktop, Cursor, Claude Code) without overwriting other servers, and `--off` removes it.
- **Why:** MCP clients can inspect logs, replay requests, deploy folders and manage databases through structured tools, resources and prompts instead of running shell commands. Running the server locally in the CLI keeps the admin API off the internet (D-005), reuses existing pairing and phone discovery (D-123), and enforces secret safety: `dukoi_env_list` returns names only, `dukoi_env_set` never echoes values, and database URLs mask passwords.
- **Trade-off:** It only runs on a paired computer with the CLI installed; web-only or remote MCP clients still can't reach the admin API directly.

### D-127: The `mcp-server` template signs assistants in with OAuth, approved by a code in the app's log
- **Status:** Decided
- **Date:** 2026-12-02
- **Decision:** The template's `auth.js` is a small OAuth 2.1 authorization server: discovery (RFC 9728 and RFC 8414), dynamic client registration (RFC 7591, https or loopback redirect URIs), the authorization code flow with PKCE S256 only, one-hour access tokens and 30-day refresh tokens that work once, and revocation (RFC 7009). Codes and tokens are stored as SHA-256 hashes in `DATA_DIR/sign-in.db`. To approve an assistant, the person types a 6-digit code the app writes to its own log, which only the phone and paired computers can read (`dukoi logs`). Five wrong codes end a request, and the app makes at most five codes every 10 minutes. Sign-in works only over https or on localhost: on a plain-http address the approval page says to use `dukoi expose` and makes no code.
- **Why:** The template used to answer anyone who could reach `/mcp`, so a public URL handed your tools to the internet. Claude.ai's custom connectors can't send a fixed token, so OAuth is the only lock that works for them, and `dukoi expose --auth` (D-125) doesn't fit for the same reason: Claude.ai can't send its token or sign in to its cookie page. The app's log is a channel only the owner can read, so there's still no password anywhere (`docs/security.md`) and the template deploys with zero edits. OAuth 2.1 clients such as Claude Code refuse to fetch tokens over plain http except on localhost, and the phone has no certificate on Wi-Fi, so sign-in can't finish there. Stopping early is clearer than letting the assistant fail after the person has typed the code. We kept sign-in on Wi-Fi rather than leaving the Wi-Fi address open, so anyone on the same network can't call your tools.
- **Trade-off:** Assistants can't connect on Wi-Fi alone any more. They need the public URL, so their requests go through Cloudflare even when the computer is on the same Wi-Fi as the phone, and connecting takes two steps: `dukoi expose`, then the code. `dukoi inspect` (D-124) shows paired computers the request bodies, which include the code and tokens. The quick tunnel URL changes on restart, which breaks a connector until it's added again; a custom domain doesn't.

### D-128: The `whatsapp-mcp` template uses Baileys, and shows its link code only on Wi-Fi
- **Status:** Decided
- **Date:** 2026-12-20
- **Decision:** The template is `lharries/whatsapp-mcp` rewritten for Node: Baileys (pure JavaScript and WebAssembly) links the phone to WhatsApp as a linked device, `node:sqlite` keeps the messages, and the MCP server and OAuth sign-in are the ones from `mcp-server` (D-127). The QR code shows only on plain-http addresses, never through a public URL, and the page never shows messages, names or numbers. `send_file` takes only https links, checked at every redirect, so an assistant can't be tricked into sending files or pages from the phone itself.
- **Why:** The original needs Go, a C compiler and Python, and the phone has only Node. It also talks to assistants over stdio on the same computer, which doesn't fit an app on a phone.
- **Trade-off:** Baileys isn't official. WhatsApp can change its protocol, which needs a new Baileys version, and can block accounts that misuse it. Its packages add about 6 MB to the APK, when the other eight add about 2 MB together. `auth.js` is now in two templates, so a fix has to go in both.

## Open questions

| Question | Options | Decides |
| --- | --- | --- |
| Solo or with a cofounder? | | Pace, YC application |
| Device lab models | Which Redmi and Oppo | Test coverage |
| Lowest Android version | 10 (reach) or 12 (simpler) | Setup steps, test matrix |
| First business angle | AI agents with phone hardware, or offline edge compute for Indian shops | Phase 2 priorities |
| 100 MB tunnel upload limit | Is chunking enough for the file storage starter? | Starter design |
| Is Dukoi the main bet? | Main bet, or one project of several | Any YC application |
