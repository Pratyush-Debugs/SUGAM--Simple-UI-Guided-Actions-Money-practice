# SUGAM — Simple UI, Guided Actions & Money practice

A cognitive and neuro-inclusive accessibility layer for the web, with a safe UPI practice sandbox. SUGAM is a Manifest V3 extension for Chrome and Microsoft Edge, in **English and Hindi (हिन्दी)**.

**Who it is for:** people with autism, dyslexia, intellectual disabilities or other cognitive impairments (recognised under the RPwD Act and Odisha's BBSA scheme), and their caregivers and teachers.

**The problem:** most accessibility tools focus on sight or hearing. Dense text, countdown timers, dark patterns and 25-field forms on public portals cause real overload and anxiety for neurodivergent users, and scams target exactly these moments.

## What it does

- **Calmer pages:** comfort settings, dyslexia-friendly fonts (bundled, work offline), reading ruler, Bionic Read, hidden pop-ups.
- **Easy-read summaries** with pictograms, made entirely on the device.
- **Form Wizard:** turns long forms into one calm question at a time. It never submits a form and never touches passwords, PINs or OTPs.
- **Stop the movement:** sliders, autoplay videos, GIFs and moving adverts are stopped or covered, and sale clocks are covered with the day the offer ends. Real time limits stay in view.
- **Take a break:** a calm screen with one tap to a trusted person or the 1930 Cyber Helpline.
- **Speak:** press one button and say what is needed in Hindi or Hinglish ("padhkar sunao", "timer hatao"). The right helper starts, with Undo. Every command also has a picture to tap. Voice never pays, submits or fills in a box, and it is off on bank, payment and password pages.
- **Safe UPI practice (SafePay Trainer):** 13 short lessons on a pretend phone, in English and Hindi: paying safely, spotting scams (fake refunds, "scan to receive" QR codes, fake KYC and "digital arrest" calls) and what to do after a scam.

## Privacy and permissions

- **No standing access to websites.** SUGAM runs on a page only when the user opens it there (popup, `Alt+Shift+S`, or the right-click menu). Turning on **"Use SUGAM on every website"** asks Chrome's permission first, and can be turned off at any time.
- **No server, no account, no cloud AI.** Summaries, the dictionary, reading aloud and the UPI practice all run in the browser. Banking, payment and password pages are never summarised. One exception to know about: voice answers in the Form Wizard use Chrome's own speech recognition, which may send the spoken words to Google to turn them into text. Typing works without it. The **Speak** button does not use it: its commands are understood on the computer, and no sound or words are saved or sent.
- **What is saved, and where.** The choice of helpers is saved in the browser's settings and follows the user's browser account if sync is on. The trusted person's number, the last 8 summarised pages and unfinished form answers stay on this computer. Form answers belong to the website they were typed on, and those saved by "Stop the movement" are removed when it is turned off.
- **The microphone** is allowed once, on a set-up page, and is open only from the press of Speak until the answer.
- **Translate works on the page itself, with no key.** Turning on Translate replaces the English words on the page with Hindi, right where they stand (and Hindi with English), using Chrome's own on-device translator (Chrome 138 or newer; a one-time language pack is downloaded when Translate is first turned on, and Chrome asks for one press on each website). The page text never leaves the device, banking and password pages are never changed, and turning Translate off brings back every original word.
- **The caregiver PIN is never stored.** Only a salted hash of it is kept.
- **Zero residue.** Switching SUGAM off restores the page exactly as the website rendered it.

## Try it

1. Download or clone this repository.
2. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and choose the [`SUGAM/extension`](SUGAM/extension) folder.
4. Click the SUGAM icon on any page. Choose a language at the top of the popup.

## Project layout

| Path | What is there |
| :--- | :--- |
| `SUGAM/extension/manifest.json` | Extension manifest (permissions above) |
| `SUGAM/extension/background/` | Service worker: shortcuts, menus, on-demand injection |
| `SUGAM/extension/content/` | Page helpers: `content.js` core plus one file per feature in `features/` |
| `SUGAM/extension/shared/` | Storage, translations (`i18n.js`), safe DOM helpers, sensitive-site rules, on-device summariser, injector |
| `SUGAM/extension/popup/`, `sidepanel/`, `sandbox/` | Popup, easy-read side panel, UPI practice |
| `SUGAM/extension/voice/` | Speak: microphone set-up, the hidden listener page, and the speech engine with its Hindi model (about 50 MB) |
| `SUGAM/extension/fonts/` | Bundled fonts (SIL Open Font License) |
| `SUGAM/extension/tests/` | Unit tests, browser tests and sample pages |

## Development

Needs Node.js 20 or newer. Run from the repository root:

```bash
npm install
npx playwright install chromium   # once, for browser tests

npm test            # unit tests + verification suite
npm run test:e2e    # Playwright: loads the real extension in Chromium
npm run lint        # ESLint
npm run format      # Prettier
```

GitHub Actions runs lint, format check, unit tests and browser tests on every pull request.

The browser tests check SUGAM's promises in a real browser: switching off leaves no trace, the Form Wizard never submits or stores private values, SUGAM does not run on sites it was not given, and the side panel, UPI practice and on-page helpers work in Hindi.

More detail on features and coding rules: [`SUGAM/extension/README.md`](SUGAM/extension/README.md).
