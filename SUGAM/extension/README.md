# SUGAM (Simple UI, Guided Actions & Money practice)

**SUGAM** is an accessible Manifest V3 browser extension built for desktop Chrome and Microsoft Edge. It supports people with autism, dyslexia, intellectual disabilities, and cognitive impairments, along with their caregivers and teachers.

Initial market: **India**  
Supported languages: **English** and **Hindi (हिन्दी)**.

---

## 🎨 Color Palette

| Name | Hex | Usage |
| :--- | :--- | :--- |
| **Warm white** | `#FAF8F5` | Primary body background |
| **Deep plum** | `#59366E` | Primary branding, buttons, active states, focus rings |
| **Lavender** | `#E7DDF0` | Soft containers, borders, chip backgrounds |
| **Pale lilac** | `#F3EDF7` | Header background, card tints, breathing circle |
| **Charcoal** | `#29252D` | Primary readable high-contrast text |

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

### 3. Dyslexia-Friendly Font (`4.4`)
- Choose between **Lexend**, **Atkinson Hyperlegible**, **OpenDyslexic**, and System Sans-Serif.
- Unicode-range protection ensures Hindi text falls back to **Noto Sans Devanagari**.

### 4. Reading Ruler (`4.5`)
- Gentle horizontal reading band that follows mouse or arrow keys.
- `pointer-events: none` ensures clicks pass through to the page. `Esc` dismisses.

### 5. Bionic Read (`4.6`)
- Bolds the first ~40% of words in main content paragraphs. Latin only; leaves Hindi and other Indian-script text untouched.

### 6. Summarise with Pictures (`4.7` & Side Panel)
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
- One **Speak** button on the page (or `Alt+Shift+V`). It understands a fixed list of 13 commands in Hindi and Hinglish, in `shared/voice-commands.js`.
- **Only a whole phrase starts a helper.** Anything less shows pictures to choose from. "Turn everything off" asks first, and changes have an Undo.
- Requests to pay, submit, or fill in an OTP or password are refused.
- There is no button on bank, payment and password pages (`SensitiveDetector.isVoiceOff`).
- The words are understood on the computer by Vosk with a small Hindi model (`voice/engine/`, Apache License 2.0). The listener page closes after 10 minutes without use.
- The microphone is allowed once on `voice/setup.html`, because Chrome cannot ask from the popup.

### 9. Safe UPI & Money Practice (`5.1` MUST)
- Dedicated interactive smartphone sandbox (`sandbox/upi-practice.html`).
- Practice balance: ₹2,500 demo money.
- Practice PIN: `1234`.
- Guided steps: Choose person → Amount in words → Review → PIN → Success receipt.
- **Scam Spotter Scenarios:**
  1. Fake refund request (*"Enter PIN to receive ₹5,000 refund"* → Teaches: **Never enter PIN to receive money!**)
  2. Scan-to-receive QR scam (*"Scan QR to claim lottery"* → Teaches: **Scanning QR always sends money!**)
  3. Fake KYC SMS link (*"Urgent: Account blocked in 2 hours"* → Teaches: **Banks never threaten via links!**)
  4. Genuine grocery store payment (*Safe verified QR pay*).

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
