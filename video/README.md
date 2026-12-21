# Landing page video

The 45 second intro on dukoi.com, made with [Remotion](https://www.remotion.dev). The voiceover, music and UI sounds come from ElevenLabs and live in `public/audio`.

## Edit it

```bash
bun install
cd video
bun run studio      # preview in the browser
```

- Each scene is one file in `src/scenes`. One idea per scene.
- `src/timeline.ts` holds when each scene starts. Move these when the voiceover changes.
- Colours come from the site (`src/theme.ts`). Type is Nunito, with Geist Mono for commands.
- Icons are Hugeicons copied from `site/src/lib/icons` into `src/icons.ts`.

## Audio

Put these in `public/audio`. A missing file is skipped, so the video still renders without it.

| File | What it is |
| --- | --- |
| `voiceover.mp3` | The narration (ElevenLabs, British female voice) |
| `music.mp3` | A soft instrumental bed, about 48 seconds |
| `tap.mp3`, `chime.mp3`, `whoosh.mp3`, `typing.mp3` | UI sounds |

The script is in `script.md`, with the captions the site shows while the video plays muted.

## Render and publish

```bash
bun run render       # writes build/dukoi.mp4
scripts/publish.sh   # compresses it and copies the video, poster and captions into site/static/video
```

If Remotion can't download its own Chrome, point it at one you have: `REMOTION_BROWSER=/path/to/chrome-headless-shell bun run render`.
