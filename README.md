# Card Catalog — a block-based note app

A Notion-style block editor reimagined as a library card catalog: notes are "cards"
filed in a wooden drawer, built out of small draggable blocks, with a pull-string lamp
that switches between a daytime "Reading Room" and a dim "After Hours" mode.

Built with vanilla HTML, CSS, and JavaScript — no frameworks, no build step.

## Why this instead of a generic to-do app
Most beginner note-app clones are a flat list of `<textarea>`s. This one implements the
actual mechanics of a block editor — the same core idea behind Notion, BlockNote, and
similar tools — while wrapping it in a distinct visual metaphor instead of a generic
dashboard look.

## Features
- **Block-based editing** — each line is a typed block: paragraph, heading, checklist
  item, quote, code line, or divider.
- **Slash commands** — type `/` on an empty block to open a menu and pick a block type,
  the same interaction Notion popularized.
- **Drag-to-reorder** — grab the punched hole on the left edge of any block to reorder it
  (HTML5 drag-and-drop, no libraries).
- **Keyboard flow** — `Enter` creates a new block below, `Backspace` on an empty block
  deletes it and moves focus to the previous one.
- **Multiple notes** — filed as tabs in the sidebar drawer, each with its own title and
  timestamp.
- **Markdown export** — "Stamp to .md" converts the current note's blocks into a real
  Markdown file and downloads it.
- **Theme toggle** — a literal lamp pull-cord switches between light ("Reading Room")
  and dark ("After Hours") themes.
- **Persistence** — everything autosaves to `localStorage`, so notes survive a page
  refresh with no backend required.

## Tech Stack
HTML, CSS (custom properties for theming, CSS clip-path for the drawer tabs), and
vanilla JavaScript (no frameworks, no build tools, no dependencies at runtime).

## How to Run
No build step — just open it:
```bash
# Option 1: just open the file
open index.html          # macOS
start index.html         # Windows

# Option 2: serve it locally (recommended, avoids some browser file:// restrictions)
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deploying it live
Since it's static files, you can deploy for free in under a minute:
- **GitHub Pages**: push this folder to a repo, enable Pages in repo settings, done.
- **Netlify / Vercel**: drag-and-drop the folder onto their dashboard.

## Possible Extensions
- Inline text formatting (bold/italic/links) within a block
- Import a `.md` file back into blocks
- Nested blocks / indentation for outline-style notes
- Sync notes across devices with a small backend (e.g. Supabase or Firebase)
