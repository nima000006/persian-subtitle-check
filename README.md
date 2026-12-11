# Persian Subtitle Check · زیرنویس‌سنج

A small, browser-local preflight for Persian SRT subtitles. See the same text rendered with RTL and LTR base direction, without changing the subtitle content or timestamps.

## Use the standalone demo
Open `dist/index.html` in a browser after building, or use the prepared standalone HTML file. The built-in example is fictional. Select a UTF-8 `.srt` file (up to 2 MB), or drag it to the drop area. Pick a cue to compare it. Mixed strong RTL/LTR letters, digits in an RTL line, and explicit direction marks flag a cue for inspection. Punctuation next to RTL letters is listed as context, not on its own a probable problem. Malformed blocks are skipped individually; cues with invalid timestamp syntax or order remain visible with a warning.

No server, upload, storage, analytics, external assets or runtime network access. The renderer does not execute subtitle markup. Line endings and a leading UTF-8 BOM are interpreted as separators/encoding metadata; displayed text and the timing line are not rewritten. This is a browser direction comparison, not a simulator of VLC, Subtitle Edit or any specific player, and it does not play, repair or export subtitles. It does not detect every world script or every problematic Unicode arrangement.

## Develop and verify

- Node.js ≥22, with native TypeScript stripping available for the test runner.
- `npm ci`
- `npm run dev` for the development server.
- `npm run build` for type-checking and the standalone build.
- `npm test` for parsing/flagging unit tests.
- `npx playwright install chromium`, then `npm run test:browser` after building. Set `CHROMIUM_EXECUTABLE` to use an existing compatible Chromium.

The browser checks use the built file through `file:`, including offline mode, RTL/LTR geometry, file import, drag-and-drop, keyboard controls, literal rendering, and 320 px viewport. No player-specific result is implied.

### Why this tool?
Reports in [Subtitle Edit #12434](https://github.com/SubtitleEdit/subtitleedit/issues/12434) and [Nuvio #1373](https://github.com/NuvioMedia/NuvioDesktop/issues/1373) document text-order and punctuation issues in real software. The demo uses newly written example text only; it does not distribute files from either report.
