# SUGAM (Simple UI, Guided Actions & Money practice)

**SUGAM** is an accessible Manifest V3 browser extension built for desktop Chrome and Microsoft Edge. It supports people with autism, dyslexia, intellectual disabilities, and cognitive impairments, along with their caregivers and teachers.

Initial market: **India**  
Supported languages: **English** and **Hindi (हिन्दी)**.

---

## 🎨 Color Palette

| Name | Hex | Usage |
| :--- | :--- | :--- |
| **Warm paper** | `#FAF9F6` | Primary body background |
| **Forest green** | `#1E5A3E` | Primary branding, buttons, active states, focus rings |
| **Sage border** | `#AECAB8` | Soft containers, borders, chip backgrounds |
| **Soft sage** | `#EAF3ED` | Header background, card tints, breathing circle |
| **Charcoal** | `#1E1E1E` | Primary readable high-contrast text |

---

## 🛡️ Non-Negotiables & Guarantees

1. **One-Tap Master Switch (Zero Residue):**
   - Toggling the master switch off completely undoes every injected style and node from the page.
   - Screen reader announces `"SUGAM helpers off"`.
   - Injected UI uses a isolated Shadow DOM container (`#sugam-root`) which is completely removed from the DOM on teardown.
   - Bionic reading text modifications are restored cleanly and losslessly.
   - Toggling the switch back on re-applies previous user settings.
   - Includes a floating `"SUGAM is on: Turn off"` badge and shortcut (`Alt+Shift+S`).
2. **Never Submits or Moves Money:**
   - SUGAM **never** submits a form, approves a payment, or moves money.
   - The Form Wizard populates values using native setters, dispatches standard `input` and `change` events, and lets the user review and click submit on the website themselves.
3. **Sensitive Field & Privacy Protection:**
   - SUGAM **never** reads aloud, stores, logs, or sends PINs, OTPs, passwords, card numbers, or CVVs.
   - Sensitive domains (SBI, HDFC, ICICI, Paytm, PhonePe, BHIM, Razorpay, Income Tax, UIDAI, etc.) automatically disable summaries, and their clocks and timers are left alone.
   - On encountering sensitive fields, the Form Wizard notifies the user with a calm note: *"This is a private password or PIN. SUGAM never touches private details. Please type directly into the website's own secure box."*
4. **On-Device Summaries:**
   - An on-device summariser picks the most useful sentences (the first one, those with numbers, ₹ amounts and words like *date*, *fee*, *apply*) and shows at most 8 as easy-read cards with Indian context pictograms (Rupee, UPI, QR, OTP, Bank, Bill).
   - No page text is sent anywhere: SUGAM has no server and no cloud AI. Sensitive pages (banking, payment, passwords) are never summarised.
   - The one feature that may send spoken words is voice answers in the Form Wizard (not the Speak button): Chrome's own speech recognition may send the spoken words to Google to turn them into text.
5. **Machine Output Labels:**
   - Each summary says where it was made: *"Made on this device. Nothing was sent to the internet."*
   - *"Computer translation. Check amounts and dates in the original."*
   - A page's clock is only covered, never changed: the website's own time limit still runs, and the note never says otherwise.

---

## 📱 Core Features

### The panel
- **Four helpers at a time.** The button under them, a step of the mouse wheel, a swipe or the keyboard brings the next four (`tests/e2e/panel.spec.js`). The order never changes by itself.
- **Always in view:** the on/off switch, the language button, Comfort settings, Take a break, Find my way and Help.
- A helper that is on is dark green **with a tick and the word "On"**. The other card colours are decoration only.
- Every word is in `shared/i18n.js`, in English and Hindi. Icons: [Lucide](https://lucide.dev) (`icons/LICENSE-Lucide.txt`).

### 1. Visual Comfort Mode (`4.1`)
- **Controls:** Text size (100% to 200%), Line spacing (1.5 to 2.0), Letter & word spacing up to WCAG 1.4.12 values, Left-align text override, Max line length (50-75ch).
- **Themes:** Cream, Soft Blue, Soft Grey, Dark, High Contrast.
- **Hide popups.** Stopping movement is its own helper (see below).

### 2. Stop the movement (`4.3`)
- **What calm means here:** a calm page is a page where nothing moves by itself.
- Stops animations, sliders, autoplay videos, GIFs and scrolling strips. Then it compares pictures of the visible page (kept in memory only, never saved or sent) to find what still moves, and holds or covers that.
- **Movement inside adverts:** an advert from another website can only be stopped after "Use SUGAM on every website" is allowed. Otherwise it is covered, with a **Show** link.
- **Ticking clocks** are covered without being asked: with the time left in plain words. A clock SUGAM is not sure about comes back at 2 minutes. A clear **exam, booking or payment limit** stays in view and is never touched.
- **Live numbers** (share prices, scores) keep updating and are never frozen, because an old price that looks live could mislead someone.
- The messages work like notifications: one for the movement, one for the countdown. After a few seconds each shrinks to a small **✕**. One click on a cross puts that part back. If that needs a page refresh, SUGAM does it, and asks first only when something typed could be lost.
- **The time is never hidden.** The label in the clock's place always tells the time left in plain words. Only the ticking is hidden.
- **Cookie messages** are hidden, also when they come late (`content/features/cookie-banner.js`). SUGAM presses nothing, so no choice is made and this is not a privacy protection. A short note offers **Show it**. The message stays on bank, payment and password pages, where the page shows nothing without a choice, and where the choice is to pay.
- Saves non-sensitive form drafts on this device.
- **Not every movement can be found.** The note says how many parts are still moving.

### Numbers Helper (`5.6`)
- Shows rupee amounts of ₹1,000 or more in plain words right beside the number in a sentence, and in a small line under a price tag: "₹49,999" gets "49 thousand 999 rupees", and "₹7.57 - 8.96 Lakh" gets "7 lakh 57 thousand to 8 lakh 96 thousand rupees".
- Only the price to pay gets words, never a crossed-out old price. Long phone and account numbers are shown in small groups.
- **The page's own words are never changed.** SUGAM keeps watching, so prices that load late or change get the right words.
- **Silent when unsure.** A number is called rupees only when a money mark is beside it, so counts of people or ratings are left alone.
- Where a small box has no room, the words appear when the person points at the price.

### Take a break
- Full-page calm screen with a breathing guide, and one-tap contact to a trusted helper or the 1930 Cyber Helpline.

### Find my way
- A short list on the page: **Go to the main part**, the page's own headings with **You are here**, the website's search box, its home page, and **How I got here** (the last pages of this tab). After a choice the list closes and one small round button stays in the top right corner for the next choice, also on the next pages of the same website. **Back to where I was** is then in the list.
- **The round button hides while the person reads on.** Scrolling up a little, the end of the page, or the mouse in that corner brings it back. A note says so once. The ✕ on the list removes the button.
- **First press of Tab:** "Go to the main part" appears, unless the website has its own working skip link or there is little to skip.
- **You were here:** after a minute or more away, a note names the part that was on the screen. SUGAM cannot know where the person was reading.
- Places are found by how the page is built (`shared/page-map.js`), never by a list of websites. A page without headings gets a plain message, not guessed headings.
- **Presses nothing and fills in nothing.** It asks before leaving a page where something was typed.
- "How I got here" stays in the browser's memory until the tab closes or SUGAM is turned off. It is never sent. Bank, payment and password pages are left out. Only pages where SUGAM was running are in it.

### 3. Dyslexia-Friendly Font (`4.4`)
- Choose between **Lexend**, **Atkinson Hyperlegible**, **OpenDyslexic**, and System Sans-Serif.
- Unicode-range protection ensures Hindi text falls back to **Noto Sans Devanagari**.
- SUGAM's own panel, side panel and Speak page always use Lexend (`shared/fonts.css`), with no text under 16px and no words in capitals. `tests/e2e/easy-to-read.spec.js` checks this in English and Hindi.

### 4. Reading Ruler (`4.5`)
- Gentle horizontal reading band that follows mouse or arrow keys.
- `pointer-events: none` ensures clicks pass through to the page. `Esc` dismisses.

### 5. Bionic Read (`4.6`)
- Bolds the first ~40% of words in main content paragraphs. Latin only; leaves Hindi and other Indian-script text untouched.

### 6. Quick read (`4.7` & Side Panel)
- Extracts main content and creates at most 8 short, plain cards.
- Matches key concepts to open SVG pictograms (₹, UPI, QR, OTP, Bank, Bill, Doctor, Bus, etc.).
- Audio listen button on each card.

### 7. Read Aloud (`4.8`)
- Reads the main text one sentence at a time, marks that sentence on the page and keeps it in view.
- A small bar with **Pause** and **Stop** shows only while it reads. `Esc` also stops it.
- Says ₹ amounts in words ("₹49,999" as "49 thousand 999 rupees"), and leaves out menus, cookie notices and hidden text.
- Uses **only voices installed on the computer**, so the text is not sent to an online voice. Where there is none for a language (often Hindi), it says so. Windows voices: Settings → Time & language → Speech → Add voices.
- Never reads sensitive fields, and hides one-time codes, PINs and card or Aadhaar numbers in the page text.

### 8. Form Wizard (`4.9`)
- Transforms intimidating web forms into one question per screen.
- Clear hints, dictation support, friendly specific errors.
- "Check your answers" review screen. SUGAM never submits forms.

### Speak (voice commands)
- One **Speak** button on the page (or `Alt+Shift+V`). The shortcut starts listening at once, and the helper opens without a click.
- **People use their own words**, in Hindi or Hinglish. There is no list of sentences to match: a small language model on the computer (`voice/meaning.js`) works out which of 13 helpers is meant. How it is trained: `scripts/voice-meaning/README.md`.
- When it is not sure, it shows pictures to choose from. "Turn everything off" asks first, and changes have an Undo.
- Requests to pay, submit, or fill in an OTP or password are refused.
- There is no button on bank, payment and password pages (`SensitiveDetector.isVoiceOff`).
- The words are understood on the computer by Vosk with a small Hindi model (`voice/engine/`, Apache License 2.0). The listener page closes after 10 minutes without use.
- The microphone is allowed once on `voice/setup.html`, because Chrome cannot ask from the popup.

### 9. Safe UPI & Money Practice (`5.1` MUST)
- SafePay Trainer (`sandbox/index.html`): 13 short lessons in 3 tracks (safe payments, scams, what to do after a scam). Each has a rule, an example, a practice and a recap.
- **No real money, account or PIN.** Any 4 digits work as the practice PIN.
- **Nothing moves by itself:** no countdown and no fading. The recap opens only after the practice.
- **English and Hindi.** The lessons are in `sandbox/data/lessons.js`, the Hindi in `sandbox/data/hindi.js`. A test fails when a text has no Hindi.
- Also used by the website, where its language can be chosen at the top of the page.

### 10. Consistent Help (`5.4`)
- Persistent Help button opens quick caregiver calling, SMS, and **1930 National Cyber Fraud Helpline**.

---

## 🚀 How to Load & Test in Chrome / Edge

1. Open Chrome or Edge and go to `chrome://extensions` (or `edge://extensions`).
2. Turn ON **Developer mode** (toggle in top-right or sidebar).
3. Click **Load unpacked**.
4. Select the `SUGAM/extension` folder of this repository (the folder that contains `manifest.json`).
5. Click the SUGAM icon in the toolbar to open the extension popup!

---

## 🧑‍💻 Development

Run these from the **repository root** (Node.js 20 or newer):

```bash
npm install          # once
npm test             # unit tests + verification suite
npm run lint         # ESLint
npm run format       # Prettier (use format:check in CI)
```

- `SUGAM/extension/tests/unit/` holds `node:test` unit tests (storage, on-device summariser, safe DOM helpers, Bionic Read, manifest).
- `SUGAM/extension/tests/verify-all.js` is the original verification suite. It exits with a non-zero code on any failure.
- Pull requests are checked by GitHub Actions (`.github/workflows/ci.yml`): lint, format check and tests.

Sample test pages for testing extension behavior:

- `tests/sample-article.html`: Article with English and Hindi content.
- `tests/form-page.html`: 10-field application form for testing Form Wizard and sensitive field protection.
- `tests/countdown-page.html`, `tests/real-limit-page.html`: Pages with a sale clock and a real time limit.
- `tests/moving-page.html`, `tests/slow-banner-page.html`, `tests/home-made-banner-page.html`, `tests/live-prices-page.html`: Pages where things move by themselves.
- `sandbox/showcase/shop.html`: Demo shop (slider, scrolling strip, GIF, advert, sale clock) that works without internet.

### Coding rules for this project

- **Never put text from a web page or storage into `innerHTML`.** Use `textContent`, DOM APIs, or the helpers in `shared/dom-safe.js` (`escapeHtml`, `safeHttpUrl`, `appendEmphasis`).
- **No network calls.** SUGAM has no server and no cloud AI; keep it that way. The caregiver PIN is stored only as a salted hash (see `shared/storage.js`).
- **Every helper must be reversible.** Anything a helper adds to a page must be removed by the master switch (`teardownAllHelpers`).
- **Bundled fonts** are in `fonts/` (SIL OFL 1.1). Their family names start with `SUGAM ` so they never change a website that uses a font of the same name.
