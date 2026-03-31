# Markdown for X Articles

A Chrome extension that adds a Markdown editor overlay to the X (Twitter) Articles composer.

Write your articles in Markdown, hit "Insert into Article", and the extension converts and injects rich formatted text into X's editor.

## Features

- **Markdown editor** with live preview, right on the Articles page
- **Load .md files** from disk
- **Rich text injection** — headings, bold, italic, links, lists, blockquotes, code
- **Title extraction** — H1 becomes the article title
- **Keyboard shortcuts** — `Cmd+Enter` to inject, `Esc` to close

## Install (Developer Mode)

1. Clone or download this repo
2. Open `chrome://extensions/`
3. Enable **Developer mode** (top right toggle)
4. Click **Load unpacked** → select this folder
5. Navigate to `x.com` → compose an article
6. Click the **"✏️ Write in Markdown"** button (bottom-right)

## Usage

1. Go to `x.com/compose/article` (requires Premium+)
2. Click the floating "Write in Markdown" button
3. Write markdown or load a `.md` file
4. Preview with the Preview tab
5. Click "Insert into Article" (or `Cmd+Enter`)
6. Review and publish!

## Limitations

- **Images**: Referenced images in markdown show in preview but need manual upload to X. The extension inserts `<img>` tags but X's editor may strip external images.
- **Cover image**: Must be uploaded manually via X's UI.
- X frequently changes their DOM structure. If injection stops working, please open an issue.

## Tech

- Manifest V3 Chrome extension
- [marked.js](https://github.com/markedjs/marked) for Markdown parsing
- Content script injects UI only on X article pages
- Rich text paste via `insertHTML` / Clipboard API
