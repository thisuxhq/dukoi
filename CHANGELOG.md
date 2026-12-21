# Changelog

All notable changes to Dukoi are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.14.0] - 2026-12-21

### Added

- A 45 second intro video on the landing page, under the hero. It plays muted with captions while on screen, and **Play with sound** starts it again with the voiceover. Made with Remotion in `video/`, with the voiceover, music and UI sounds from ElevenLabs.

## [0.13.0] - 2026-12-20

### Added

- `whatsapp-mcp` template: let Claude or another AI assistant search, read and send your WhatsApp messages. Scan a code to link WhatsApp, run `dukoi expose whatsapp-mcp`, then connect your assistant. Messages are kept on the phone, and only assistants you approve can use them.

## [0.12.2] - 2026-12-05

### Changed

- Refined the hero **What’s new** Night Terminal Drawer motion: switched from one-way keyframes to interruptible compositor transitions with a custom iOS-style drawer curve (`--ease-drawer`), faster exit than enter (`360ms` in / `240ms` out), non-uniform card stagger, blur-masked copy-state crossfades, touch swipe-to-dismiss with velocity threshold and rubber-band damping, scrollbar-shift compensation, and pointer-gated hover states.

## [0.12.1] - 2026-12-05

### Fixed

- Portaled the hero **What’s new** drawer onto `document.body` so the hero entrance animation’s transform/filter no longer traps `position: fixed` behind the headline and step cards, and restored spacing after the `$` prompt in drawer command snippets.

## [0.12.0] - 2026-12-05

### Added

- Private access controls on the phone app: turn private access on or off, copy the one-click sign-in link or access token, and rotate tokens directly from an app’s screen.
- HTTP request inspector and replay on the phone app: switch between **Logs** and **Requests** in an app’s bottom sheet to view live requests, inspect redacted headers and bodies, replay a request, or clear the list (backed by local-only agent routes).
- In-app APK update notice on Android: checks `dukoi.com/download/VERSION` quietly in the background (cached for 6 hours, plus manual check in Settings) and links to `dukoi.com/download/dukoi.apk` when a new release is out.
- Hero **What’s new** pill on `dukoi.com` that opens a Night Terminal slide-over drawer showing recent releases, copyable commands, and a direct link to the changelog.

### Changed

- Updated the user guide on `dukoi.com/docs` to document `dukoi inspect`, `dukoi replay`, `dukoi expose --auth`, `dukoi env`, and the dashboard’s Requests tab and Private access controls.
- Brought internal architecture and security docs (`docs/process-management.md`, `docs/security.md`, `docs/roadmap.md`) in line with shipped decisions (D-104, D-107, D-124, D-125, D-126).

## [0.11.0] - 2026-12-02

### Added

- Sign-in for the `mcp-server` template. Assistants connect with OAuth through the app's public URL (`dukoi expose`), so Claude.ai, the Claude app and Claude Code can use it, and only the assistants you approve can call your tools. To approve one, type the 6-digit code the app writes to its log (`dukoi logs mcp-server`). There's no password to set.

### Changed

- Assistants connect to the `mcp-server` template through its public URL, because they only sign in over https. Its Wi-Fi address no longer works for them, and its approval page says to run `dukoi expose` instead.

### Fixed

- The `mcp-server` template's home page shows an `https` URL when it's opened through a tunnel.

## [0.10.3] - 2026-11-28

### Changed

- Tightened landing page copy for faster scanning and removed all em dashes.

## [0.10.2] - 2026-11-28

### Changed

- Rewrote the landing page copy and button labels to be more direct, conversational, and free of unexplained jargon (dropping terms like `CGNAT`, `foreground service`, `Signed requests`, and `Opt-in telemetry` in favor of plain language).

## [0.10.1] - 2026-11-28

### Changed

- Added subtle entrance choreography, scroll reveals and tactile micro-interactions across the landing page and site components, including interactive feature previews, blur-masked copy/state transitions, origin-aware doc popovers and full `prefers-reduced-motion` support.

### Fixed

- Kept the app-status preview panel inside the "A dashboard on your computer" feature card from overflowing on desktop viewports.

## [0.10.0] - 2026-11-25

### Added

- Local MCP server (`dukoi mcp`) over stdio so Claude Desktop, Cursor, Claude Code and other MCP clients can manage a paired phone directly over Wi-Fi or Tailscale using this computer's Ed25519 key (the admin API still never goes through a tunnel).
- `dukoi mcp install` adds Dukoi to installed MCP clients (Claude Desktop, Cursor, Claude Code) without overwriting other servers, and `dukoi mcp install --off` removes it.
- Sixteen MCP tools (`dukoi_devices`, `dukoi_status`, `dukoi_ps`, `dukoi_logs`, `dukoi_inspect`, `dukoi_releases`, `dukoi_env_list`, `dukoi_db_list`, `dukoi_deploy`, `dukoi_replay`, `dukoi_control`, `dukoi_rollback`, `dukoi_expose`, `dukoi_env_set`, `dukoi_db_create`, `dukoi_db_connect`), five resources (`dukoi://devices`, `dukoi://phone/status`, `dukoi://apps`, `dukoi://apps/{app}/logs`, `dukoi://apps/{app}/requests`) and two prompts (`debug-app`, `deploy-check`). Secrets stay safe: `dukoi_env_list` returns names only, `dukoi_env_set` never echoes values, and database URLs mask passwords.

## [0.9.0] - 2026-11-25

### Added

- Built-in HTTP request inspector and replay. Each app's stable port now keeps the last 100 HTTP requests in memory (bodies capped at 64 KB, zero disk writes, sensitive headers redacted in output).
- `dukoi inspect [app]` streams live requests, `dukoi inspect <id>` prints headers and bodies, `dukoi inspect --clear` clears the list, and `dukoi replay <id>` re-sends a captured request to the live app.
- The web dashboard's app page now has a live **Requests** tab next to **Logs**, with full request/response inspection and a one-click **Replay** button.
- Zero-config private access with `dukoi expose --auth` (and `--domain ... --auth`, `--rotate`, `--no-auth`). Dukoi's proxy gates HTTP and WebSocket traffic with a generated access token, a built-in browser sign-in page, a one-click sign-in link and `Authorization: Bearer` support — no app code changes needed. The dashboard's app page adds **Private access** controls to toggle, copy the sign-in link or token, and rotate it.

## [0.8.1] - 2026-11-13

### Changed

- The site header links to Templates and the Changelog. The footer lists the pages people look for most: templates, the APK, the CLI, the main docs, AI agents, benchmarks and llms.txt.

## [0.8.0] - 2026-11-13

### Added

- Use Dukoi away from home with [Tailscale](https://tailscale.com). Sign the phone and the computer in to the same tailnet and every command reaches the phone from any network. `dukoi pair` finds phones on your tailnet too. See [Use it away from home](https://dukoi.com/docs/pairing#away-from-home).

### Changed

- The CLI and dashboard follow the phone when its address changes, on the same Wi-Fi, a hotspot or Tailscale. They find it by its key and remember the new address, so there's no timeout and no pairing again.
- App and database URLs show the address this computer reaches the phone on, so they open from where you are.
- When the phone can't be found, the error says why: Tailscale off on this computer, the phone offline on Tailscale, or not on this Wi-Fi. It fails in seconds, not 15.

## [0.7.0] - 2026-11-13

### Added

- The phone app has Apps and Templates tabs at the bottom. Templates makes a Redis or Postgres database right on the phone, picks the apps that get its URL, and deploys any app template. Each database has its own screen with its URL, Wi-Fi access, a new password, the apps using it and its logs, and Home lists your databases under your apps.

### Changed

- The phone app's screens use narrower side margins, so more fits on a phone screen.

## [0.6.0] - 2026-11-13

### Added

- Redis and Postgres on the phone. Make one from the dashboard's new **Templates** page or with `dukoi db create redis --app my-api`, and the apps you pick get `REDIS_URL` or `DATABASE_URL` and restart. Redis is [Valkey](https://valkey.io) 9.1 and Postgres is [PGlite](https://pglite.dev) (Postgres 18). Every database has its own password, and data survives restarts and reboots. Tick **Also reachable on Wi-Fi** (or `dukoi db wifi`) to connect from your computer. Postgres uses about 400 MB of memory. Update the phone app to get it. A new [Databases](https://dukoi.com/docs/databases) page explains it.
- The dashboard has **Apps** and **Templates** tabs. Templates lists the databases and the eight app templates; pick one and it's on the phone in seconds. Each database has its own page with its URL, the apps using it and its logs.
- `dukoi db` lists, connects, opens to Wi-Fi, makes new passwords for and removes databases. See `dukoi --help`.

### Fixed

- Buttons in the dashboard work again. The server assumed `https` and turned away every action, like Restart and Roll back, as cross-site.

## [0.5.0] - 2026-11-13

### Added

- `dukoi update` updates the CLI, the dashboard, the templates and the agent skill to the latest release, on macOS, Linux and Windows. When the phone app is newer than the CLI, the error now says to run it.

### Changed

- Running the install script again to update no longer ends with "Next: dukoi pair".

## [0.4.3] - 2026-11-13

### Fixed

- Releases run on a Blacksmith Mac. The move to Blacksmith put them on a Linux runner, which has no Android SDK and can't sign the macOS CLI, so 0.4.2 never shipped. Its fix is in this release.
- Ctrl+C now stops `dukoi dashboard` straight away. With a dashboard tab open, it used to wait until you closed the tab.

## [0.4.1] - 2026-11-13

### Fixed

- Each `dukoi bench` test now ends on time. A request that never got an answer could keep a test waiting, so every request now has its own 10-second limit, and anything still waiting when time is up is dropped and not counted.
- dukoi.com/bench says "1 phone, 1 run", not "1 phones, 1 runs".

### Changed

- Our first lab phone, a Nothing Phone (3), is now on [dukoi.com/bench](https://dukoi.com/bench) with the Lab badge.

## [0.4.0] - 2026-11-13

### Added

- `dukoi bench` measures how fast your phone is. It deploys a small notes API, loads it with 50 connections over Wi-Fi, through a quick link and again after 10 minutes, then removes it and prints requests a second, p99 latency and the battery temperature. `--quick` takes about 3 minutes instead of 13. Nothing to install, but update the phone app too: the temperature and `--share` need it.
- `dukoi bench --share` adds your result to [dukoi.com/bench](https://dukoi.com/bench), which compares phone models by the median of everyone's runs. The phone signs the result, and nothing personal is sent. A new [Benchmark your phone](https://dukoi.com/docs/bench) page explains it.
- `dukoi status --json` now includes the phone's maker and chip.

## [0.3.0] - 2026-11-12

### Added

- The Dukoi skill for coding agents. Installing the CLI now teaches Claude Code, Codex, Cursor, Gemini CLI and OpenCode what runs on the phone and every command, so "build a bot and deploy it to my phone" works the first time. `dukoi skill` adds it to an agent you install later, and `npx skills add thisuxhq/dukoi` adds it without the CLI. A new [AI agents](https://dukoi.com/docs/ai-agents) page explains it, and the skill is also at dukoi.com/skill.md.

## [0.2.1] - 2026-11-12

### Fixed

- A quick link keeps its URL when the Dukoi agent restarts. Before, every restart asked Cloudflare for a new link and left the old tunnel running, which used up Cloudflare's limits faster.
- When a custom domain can't be set up, the phone now shows Cloudflare's reason, not just "cloudflared failed".

## [0.2.0] - 2026-11-12

### Added

- Three new templates. **Webhook inbox** gives you an address for webhooks and shows each one as it arrives. **Uptime watch** checks your sites every minute and sends a push through ntfy when one goes down. **Cron jobs** runs your code on a schedule and shows how each run went. Start one with `dukoi init`, or from **Try a template** on the phone.

## [0.1.1] - 2026-11-12

### Changed

- Buttons on the phone that wait on something slow, like Get quick link, Use domain, Disconnect and Deploy, now show three rippling dots beside what they're doing, and ignore taps until it's done.

### Fixed

- `dukoi` no longer gets killed on start on some Apple Silicon Macs (`zsh: killed dukoi pair`). Bun wrote the macOS binaries with a broken signature, so the build now signs them again and checks them. The installer repairs a 0.1.0 download that's already broken, and stops with a clear error if `dukoi` won't start instead of saying it installed.

## [0.1.0] - 2026-11-11

The first version. Get the phone app from [dukoi.com/download/dukoi.apk](https://dukoi.com/download/dukoi.apk) and the CLI with `curl -fsSL https://dukoi.com/install | sh`.

### Added

- The phone app: a foreground service that keeps the agent alive, guided setup past each brand's battery savers, pairing approval on the phone and Try a template.
- The agent on bundled Node.js 24: a signed admin API, a process manager with auto-restart, releases and rollback, logs and health.
- The `dukoi` CLI: `pair`, `devices`, `unpair`, `init`, `deploy`, `start`, `stop`, `restart`, `releases`, `rollback`, `remove`, `expose`, `env`, `ps`, `logs`, `status` and `dashboard`. Every command takes `--json`.
- One-line install for the CLI: `curl -fsSL https://dukoi.com/install | sh` on macOS and Linux, `irm https://dukoi.com/install.ps1 | iex` on Windows. It installs a standalone program, so static sites deploy without Node.
- Public URLs through Cloudflare quick tunnels, or your own domain with `dukoi expose --domain`.
- The web dashboard, run on your computer by `dukoi dashboard`.
- Five templates: static-site, notes-api, file-drop, mcp-server and telegram-bot.
- The landing page and user guide at [dukoi.com](https://dukoi.com).
- The Apache License 2.0, a NOTICE file, and the contributing guide, code of conduct, security policy and issue templates.

### Changed

- DroidHost is now called Dukoi. The command is `dukoi`, the app ID is `com.thisux.dukoi` and the config folder is `~/.config/dukoi`. The CLI moves an old `~/.config/droidhost` folder over by itself. Phones with DroidHost installed need the new APK and a fresh pairing.

[Unreleased]: https://github.com/thisuxhq/dukoi/compare/v0.14.0...main
[0.14.0]: https://github.com/thisuxhq/dukoi/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/thisuxhq/dukoi/compare/v0.12.2...v0.13.0
[0.12.2]: https://github.com/thisuxhq/dukoi/compare/v0.12.1...v0.12.2
[0.12.1]: https://github.com/thisuxhq/dukoi/compare/v0.12.0...v0.12.1
[0.12.0]: https://github.com/thisuxhq/dukoi/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/thisuxhq/dukoi/compare/v0.10.3...v0.11.0
[0.10.3]: https://github.com/thisuxhq/dukoi/compare/v0.10.2...v0.10.3
[0.10.2]: https://github.com/thisuxhq/dukoi/compare/v0.10.1...v0.10.2
[0.10.1]: https://github.com/thisuxhq/dukoi/compare/v0.10.0...v0.10.1
[0.10.0]: https://github.com/thisuxhq/dukoi/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/thisuxhq/dukoi/compare/v0.8.1...v0.9.0
[0.8.1]: https://github.com/thisuxhq/dukoi/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/thisuxhq/dukoi/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/thisuxhq/dukoi/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/thisuxhq/dukoi/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/thisuxhq/dukoi/compare/v0.4.3...v0.5.0
[0.4.3]: https://github.com/thisuxhq/dukoi/compare/v0.4.1...v0.4.3
[0.4.1]: https://github.com/thisuxhq/dukoi/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/thisuxhq/dukoi/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/thisuxhq/dukoi/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/thisuxhq/dukoi/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/thisuxhq/dukoi/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/thisuxhq/dukoi/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/thisuxhq/dukoi/releases/tag/v0.1.0
