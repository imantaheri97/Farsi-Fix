# Farsi Fix | فارسیِ به‌هم‌ریخته

[فارسی](README.md) · [Desktop demo](screen.png) · [Mobile](phone.png)

[Download the latest offline HTML](https://github.com/imantaheri97/Farsi-Fix/releases/latest/download/Farsi-Fix.html)

Offline Persian text cleanup for mixed-script material copied from PDFs, websites and chat. No translation or rewriting.

## Use

Download **Farsi-Fix.html** and open it in a modern browser. Everything including Vazirmatn is embedded. Alternatively, open **index.html** with the source tree intact. No installation or server is required.

1. Replace the fictional sample using Paste or your device's native paste command.
2. Compare both panes or switch to the preview tab on mobile. Direction controls change presentation only. Parentheses and characters retain their logical order.
3. Open «نمایش تغییرات» to inspect each edit, its reason, Unicode values and one-based line and code point position in the original. Insertions point to the next character boundary.
4. Copy Unicode plain text, download UTF-8 TXT or export escaped RTL HTML. Pasted plain text can look different depending on the destination application.

## Version 1.1

- Expand the editor with the fullscreen button. Exit with Esc or the exit control. An expanded in-window layout works where native fullscreen is unavailable.
- Find a change in the original and step through matches. An insertion selects the adjacent character and shows the insertion point in context.
- Compare suggestions using before/after snippets. Adjacent digit edits are grouped. Accept all includes rejected and off-screen suggestions. Undo all resets decisions to pending. Both actions leave automatic cleanup and PDF date decisions alone.
- The app can suggest moving fragments of a date within one line of pasted Persian text. Check the original document before applying each repair. The app cannot infer missing digits or reliably restore scrambled text. It does not parse PDF files or images.

## Demo

Default cleanup converts `سلام ،امروز يك خبر خوب دارم!` to `سلام، امروز یک خبر خوب دارم!`. The version string `v2.1.0` stays intact. The app opens with the [full before/after example](README.md).

## Controls and limits

- Three independent defaults normalize Arabic yeh and kaf in likely Persian prose, remove trailing spaces and tabs, and adjust spacing around Persian punctuation.
- Enable Persian or Latin prose digits, common verb half-spaces or probable PDF line wraps to review individual suggestions. Accept or reject each one. Editing the original resets decisions.
- **Replace all half-spaces with ordinary spaces** converts each U+200C to one U+0020, even inside links and code. Consecutive spaces are preserved. This mode suspends cleanup and is mutually exclusive with deletion.
- **«فقط حذف همهٔ نیم‌فاصله‌ها»** is a separate explicit mode. It deletes every U+200C, including those inside code and links, without inserting spaces or running the other rules. For example, `می‌روم` becomes `میروم`. Ordinary spaces, U+200D and direction controls survive.
- Common URLs, emails, paths, code, versions, phones, dates and decimals are protected by patterns in normal mode. Wrap code in backticks or triple-backtick fences. Detection of code, language and corrupted PDF text is heuristic. Check important material manually. Browser text controls can normalize CRLF to LF.
- Invisible direction controls are reported and retained. Some suspicious PDF sequences are flagged. Compare with the source document and correct scrambled letters in the input pane.

## Privacy and development

Text stays in page memory. No uploads, persistent app storage, content logging, analytics, CDNs or remote dependencies. Your device manages the clipboard and downloaded files.

Use Node.js 22+ for tests and builds. No dependency installation is needed.

```sh
node --test
node build.js
```

Edit engine.js for text rules, app.js for UI behavior, and index.html and style.css for layout. Regenerate Farsi-Fix.html before committing. CI checks that it matches the sources.

[MIT](LICENSE) · [Vazirmatn — SIL OFL 1.1](fonts/LICENSE)
