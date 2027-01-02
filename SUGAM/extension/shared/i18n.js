/**
 * SUGAM - Internationalization (i18n) Module
 * Plain 5th-grade language translations for English and Hindi.
 */

const SUGAM_TRANSLATIONS = {
  en: {
    appName: 'SUGAM',
    appSubtitle: 'Simple UI, Guided Actions & Money practice',
    comfortSettings: 'Comfort settings',
    turnOffAll: 'Turn off all helpers',
    turnOnAll: 'Turn on all helpers',
    statusOn: 'On',
    statusOff: 'Off',
    help: 'Help',
    options: 'Options',
    close: 'Close',
    back: 'Back',
    next: 'Next',
    save: 'Save',
    reset: 'Reset',
    disclaimerComputer:
      'This summary is made by a computer and may have mistakes. Check the original for money, health and legal information.',
    disclaimerTranslation: 'Computer translation. Check amounts and dates in the original.',
    floatingTurnOff: 'SUGAM is on: Turn off',
    neverOnThisSite: 'Never run on this website',
    againOnThisSite: 'Run on this website again',
    pageCannotRun: 'SUGAM cannot run on this page.',
    siteDisabled: 'SUGAM is turned off for this site.',

    // Tiles
    tileStill: 'Stop the movement',
    tileStillDesc: 'Nothing on the page moves by itself, and ticking clocks are put in plain words.',
    tileFont: 'Dyslexia font',
    tileFontDesc: 'Clean letter shapes and friendly spacing.',
    tileRuler: 'Reading ruler',
    tileRulerDesc: 'A gentle reading line that guides your eyes.',
    tileBionic: 'Bionic read',
    tileBionicDesc: 'Bold word starts to guide eye movement.',
    tileSummarise: 'Quick read',
    tileSummariseDesc: 'Short easy-read cards with helpful pictures.',
    tileReadAloud: 'Read aloud',
    tileReadAloudDesc: 'Listen to the page. The sentence being read is marked.',
    readPause: 'Pause',
    readContinue: 'Continue',
    readStop: 'Stop',
    readNoText: 'SUGAM found no text to read here.',
    readNoVoice: 'We are adding {language} voice support.',
    readAddVoice:
      'You can also add a voice in Windows: Settings > Time & language > Speech > Manage voices > Add voices > Hindi. Then close the browser and open it again.',
    readNoSound: 'The voice did not start. Please check that this tab is not muted.',
    readSecret: 'SUGAM does not read passwords, codes or card numbers aloud.',
    tileFormWizard: 'Form wizard',
    tileFormWizardDesc: 'Fill forms one easy question at a time.',
    tileTranslate: 'Translate',
    tileTranslateDesc: 'Read in Hindi or English.',
    tileMoneyPractice: 'Money practice',
    tileMoneyPracticeDesc: 'Safe UPI practice and scam spotter training.',
    tileExplainWord: 'Explain this word',
    tileExplainWordDesc: 'Tap any word to see what it means.',
    tileNumbersHelper: 'Numbers helper',
    tileNumbersHelperDesc: 'Shows rupee amounts in words, under the price.',
    tileWhereWasI: 'Where was I?',
    tileWhereWasIDesc: 'Remembers your page and task when you take a break.',

    // Speak (spoken commands)
    tileVoice: 'Speak',
    voReady: 'Getting ready',
    voListening: 'Listening. Say one thing.',
    voFinished: 'I have finished',
    voAll: 'Show all',
    voHeard: 'SUGAM heard: “{text}”',
    voMean: 'Did you mean this?',
    voAgain: 'Speak again',
    voMiss: 'SUGAM did not catch that.',
    voMissTap: 'SUGAM did not catch that. You can tap instead.',
    voFailed: 'The microphone did not start. You can tap instead.',
    voNoMicrophone: 'No microphone was found. You can tap instead.',
    voRefuse: 'SUGAM cannot do that by voice. Please do it yourself, or ask someone you trust.',
    voOffHere: 'Voice is off on bank, payment and password pages. You can still open SUGAM at the top of the browser.',
    voSugamOff: 'SUGAM is off.',
    voTurnOn: 'Turn on SUGAM',
    voTurnOff: 'Turn it off',
    voIsOn: '“{name}” is on.',
    voIsAlready: '“{name}” is already on.',
    voIsOff: '“{name}” is off.',
    voUndo: 'Undo',
    voNoUndo: 'There is nothing to undo here.',
    voStopped: 'The reading has stopped.',
    voIsBigger: 'The page is bigger.',
    voBiggest: 'The page is already at its biggest size.',
    voSizeBack: 'The page is back to its earlier size.',
    voAskOff: 'Turn everything off?',
    voYesOff: 'Yes, turn it off',
    voNo: 'No, keep it',
    voAllOff: 'Everything is off.',
    voEasyPress: 'Press the button to open Quick read.',
    voEasyOpen: 'Open Quick read',
    voHindiAlready: 'This page is already in Hindi.',
    voHindiOnce: 'The browser needs one press on this website before it translates.',
    voHindiGet: 'Get Hindi',
    voEasy: 'Quick read',
    voBigger: 'Bigger text',
    voHindi: 'Show in Hindi',
    voNumbers: 'Amounts in words',
    voLetters: 'Clearer letters',
    voStopReading: 'Stop reading',
    voOff: 'Turn everything off',
    vsTitle: 'Speak to SUGAM',
    vsIntro: 'Press Speak, say one thing, and the helper opens. Set it up once here.',
    vsStep1: '1. Allow the microphone',
    vsChoose: 'Chrome will ask a question. Choose the first answer:',
    vsAllow: 'Allow the microphone',
    vsAllowed: 'The microphone is allowed.',
    vsNotAllowed: 'The microphone is not allowed yet. Press the button again and choose the first answer.',
    vsBlocked:
      'Chrome has blocked the microphone for SUGAM. Click the sign at the left of the address bar, switch Microphone on, and reload this page.',
    vsNone: 'No microphone was found on this computer.',
    vsPrivate: 'The words spoken to this button are understood on this computer. They are not saved or sent anywhere.',
    vsStep2: '2. Show the Speak button on every website',
    vsSites: 'Without this, open SUGAM on a page first. The button never appears on bank, payment and password pages.',
    vsSitesAllow: 'Show it on every website',
    vsSitesDone: 'The Speak button is on every website.',
    vsSitesNoMicrophone: 'Every website is allowed. The Speak button appears once the microphone is allowed too.',
    vsReady: 'Ready. Open any website and press Speak.',
    vsShortcut: 'Or press {keys} on the keyboard, and say it in your own words.',
    vsReadyHere: 'Ready. Open a website, open SUGAM once, and press Speak.',

    // The panel: its frame, Comfort settings, Help and the options of each helper
    helpersOn: 'Helpers on',
    helpersOff: 'Helpers off',
    moreHelpers: 'More helpers',
    backToTop: 'Back to the top',
    helpersList: 'Helpers',
    statusOpen: 'Open',
    done: 'Done',
    optionsFor: 'Options for {name}',
    isNowOn: '{name} is now on',
    isNowOff: '{name} is now off',
    coTextSize: 'Text size',
    coLineSpacing: 'Line spacing',
    coColours: 'Page colour',
    coCream: 'Cream',
    coBlue: 'Soft blue',
    coGrey: 'Soft grey',
    coClutter: 'Extra things on the page',
    coHidePopups: 'Hide pop-up banners and chat bubbles',
    coLeftAlign: 'Start every line at the left',
    coAllSites: 'Use SUGAM on every website by itself. Chrome will ask you to allow this.',
    heIntro: 'You are safe. Here are easy ways to get help:',
    heHelper: 'Trusted helper',
    hePhoneSaved: 'Phone: {phone}',
    heCall: 'Call helper',
    heMessage: 'Message helper',
    heCopyAbout: 'Copy a few lines from this page to send to your helper.',
    heCopy: 'Copy page text',
    heCopied: 'Copied. You can now paste it in a message.',
    heNoText: 'SUGAM could not read this page.',
    heCopyTitle: 'Show your helper this page',
    heCopyStart: 'I need help with this page',
    heLine: 'Cyber helpline: 1930',
    heLineAbout: 'If anyone pressed you for a PIN, an OTP or money, call 1930. The call is free in India.',
    heCall1930: 'Call 1930',
    hePhone: 'Phone number of your helper',
    hePhoneExample: 'For example 9876543210',
    heSave: 'Save number',
    heSaved: 'The number is saved.',
    heNeedsNumber: 'Please type a phone number below and save it first.',
    heSms: 'Hi, I need help with this web page.',
    opAbout: 'What this helper does',
    opFont: 'Changes the letters on the page to clearer shapes with more space, so they are easier to tell apart.',
    opFontChoose: 'Letters',
    opFontLexend: 'Lexend (clear and well spaced)',
    opFontAtkinson: 'Atkinson Hyperlegible (each letter looks different)',
    opFontDyslexic: 'OpenDyslexic (heavier at the bottom)',
    opFontSystem: 'Plain letters of this computer',
    opFontSpace: 'Add more space between letters and words',
    opFontHindi: 'Hindi text uses Noto Sans Devanagari.',
    opRuler:
      'Puts a soft band of colour on the line you are reading and dims the rest of the page, so it is easier to keep your place.',
    opRulerHeight: 'Height of the band',
    opRulerDim: 'How dark the rest is',
    opRulerColour: 'Colour of the band',
    opLilac: 'Pale lilac',
    opYellow: 'Soft yellow',
    opBlue: 'Soft blue',
    opGreen: 'Mint green',
    opBionic: 'Makes the first letters of each word bold.',
    opBionicHow: 'How much of each word is bold',
    opLight: 'A little',
    opMedium: 'Medium',
    opStrong: 'A lot',
    opQuick: 'Shows the main points of a long page as up to 8 short cards with pictures, at the side of the page.',
    opQuickPrivate: 'The cards are made on this computer. The page text is not sent anywhere.',
    opQuickOpen: 'Open Quick read',
    opRead:
      'Reads the page aloud and marks the sentence being read. Only voices on this computer are used, so the text is not sent anywhere.',
    opSpeed: 'Reading speed',
    opSlow: 'Slow',
    opNormal: 'Normal',
    opFast: 'Fast',
    opPitch: 'How high the voice is',
    opReadWords: 'Say rupee amounts in words (₹49,999 as “49 thousand 999 rupees”)',
    opReadNow: 'Read this page now',
    opForm: 'Shows a long form one question at a time, with large buttons. You can also answer by speaking.',
    opFormButton: 'Show the Form wizard button on pages with a form',
    opFormSpeak: 'Read each question aloud by itself',
    opFormSpaces: 'Show long phone and account numbers in small groups',
    opFormOpen: 'Open Form wizard on this page',
    opFormSafe: 'SUGAM never sends a form for you, and never touches passwords, PINs or OTPs.',
    opTranslate:
      'Changes the English words on the page to Hindi, or Hindi to English. It works on this computer, and turning it off brings the original words back.',
    opTranslateTo: 'Change the page to',
    opMoney: 'A safe place to practise UPI with play money, and to learn how payment scams work.',
    opMoneyRule: 'You never type a UPI PIN to receive money. A PIN is only for sending money.',
    opMoneyOpen: 'Open Money practice',
    opWord: 'Shows a simple meaning beside a hard word. Turn it on, then select any word on the page.',
    opWordLanguage: 'Language of the meaning',
    opWordSame: 'Same as SUGAM (English or Hindi)',
    opWordEnglish: 'Always simple English',
    opNumbers:
      'Shows rupee amounts of ₹1,000 or more in words next to the number. The numbers on the page stay as they are.',
    opNumbersWords: 'Show amounts in words (₹1,50,000 as “1 lakh 50 thousand rupees”)',
    opNumbersGroups: 'Show long phone and account numbers in small groups (98765 43210)',

    // Calm Moment
    wayTitle: 'Find my way',
    wayMain: 'Go to the main part',
    wayOnPage: 'On this page',
    wayHere: 'You are here',
    wayMore: 'Show more',
    wayNoHeadings: 'This page has no headings to choose from.',
    waySearch: 'Search',
    wayHome: 'Home page',
    wayHow: 'How I got here',
    wayHowWords: 'The pages you opened, in order',
    wayBack: 'Back to where I was',
    wayWereHere: 'You were here:',
    wayHint: 'Scroll up to see “Find my way” again.',
    wayMayLose: 'If you leave this page now, what you typed may be lost.',
    wayStay: 'Stay here',
    wayLeave: 'Leave the page',
    takeABreak: 'Take a break',
    calmTitle: 'You are safe.',
    calmSubtitle: 'Nothing has been sent. Take all the time you need.',
    breatheIn: 'Breathe in slowly...',
    breatheHold: 'Hold gently...',
    breatheOut: 'Breathe out slowly...',
    callHelper: 'Call trusted person',
    messageHelper: 'Message trusted person',
    cyberHelpline: 'Call 1930 Cyber Helpline',
    returnToPage: 'I am ready to continue',

    // UPI Practice
    upiTitle: 'Safe UPI & Money Practice',
    upiBalanceLabel: 'Practice Money:',
    upiPracticePinHint: 'Your practice PIN is: 1234',
    upiSendMoney: 'Send Practice Money',
    upiScanQr: 'Scan Practice QR',
    upiPayBill: 'Pay Practice Bill',
    upiScamSpotter: 'Play Scam Spotter',
    upiRuleNeverPinToReceive: 'Important rule: You NEVER type a PIN to receive money!',
    upiRuleCheckNameAmount: "Important rule: Always check the person's name and amount before paying.",
    upiWrongPin: "That PIN was not 1234. Don't worry! Try again: 1 2 3 4.",

    // Form Wizard
    wizardStartTitle: 'What you will need',
    wizardStepOf: 'Step {current} of {total}',
    wizardCheckAnswers: 'Check your answers',
    wizardChange: 'Change',
    wizardSensitiveNotice:
      "This is a private password or PIN. SUGAM never touches private details. Please type directly into the website's own secure box.",
    wizardDoneHandoff:
      "Your answers are filled in. You can now review and tap the website's submit button. SUGAM never submits forms for you.",

    // Help Dialog
    helpTitle: 'Need help?',
    helpCaregiverContact: 'Your Trusted Helper:',
    helpNotSet: 'No helper number saved yet.',
    helpCopySummary: 'Copy page summary to send helper',
    helpSummaryCopied: 'Page summary copied to clipboard!',
    helpNationalHelpline: 'National Cyber Crime Helpline: 1930 (Toll Free)',

    spTitle: 'SUGAM Reader',

    spTabsLabel: 'Reading modes',

    spTabCards: 'Easy cards',

    spRefreshCards: 'Refresh cards',

    spReadAll: 'Read all cards',

    spLoading: 'Creating easy-read cards...',

    spMemoryTitle: 'Where you were',

    spMemoryIntro: 'SUGAM remembers your pages so you never feel lost when taking a break.',

    spNoCards: 'No summary cards available.',

    spNoPage: 'No active web page found.',

    spCouldNotSummarise: 'Could not summarise this page.',

    spListen: 'Listen',

    spListenCard: 'Listen to card {n}',

    spNoMemory: 'No recent pages recorded yet.',

    spSavedAt: 'Saved at {time}',

    spResume: 'Resume reading',

    upiSubtitle: 'Practise with play money. Learn to spot real-world scams.',

    upiResetMoney: 'Reset Demo Money (₹2,500)',

    upiBackToBrowsing: 'Back to browsing',

    upiGoldenRules: 'The 3 Golden Rules',

    upiRule1:
      '<strong>1. Never enter a PIN to receive money:</strong> A UPI PIN is <em>only</em> used to SEND money from your bank.',

    upiRule2: '<strong>2. Always check the name and amount:</strong> Look at the screen before typing your PIN.',

    upiRule3:
      '<strong>3. Stop. Check. Ask:</strong> If someone rushes or threatens you, hang up and call <strong>1930</strong>.',

    upiCoachName: 'Coach Sugam',

    upiCoachStatus: 'Here to help you practice safely',

    upiCoachWelcome:
      'Welcome! This phone uses <strong>play money</strong>. Your practice PIN is <strong>1 2 3 4</strong>. Choose an activity below to begin.',

    upiListenCoach: 'Listen to Coach',

    upiChooseMode: 'Choose Practice Mode:',

    upiModeSend: 'Send Money (Standard Flow)',

    upiModeScam1: 'Scam 1: "Enter PIN to Receive Refund"',

    upiModeScam2: 'Scam 2: "Scan QR to Receive Lottery"',

    upiModeScam3: 'Scam 3: "Urgent Bank KYC Threat"',

    upiModeShop: 'Genuine Grocery Shop Payment',

    upiPhoneLabel: 'Virtual UPI Smartphone Screen',

    upiDemoTag: 'DEMO UPI APP',

    upiHello: 'Hello, Rahul!',

    upiPlayBalance: 'Play Balance: ₹{amount}',

    upiWhoToPay: 'Who do you want to pay?',

    upiVerifiedShop: 'Verified Shop',

    upiPayingSomeone: 'Paying Someone',

    upiPaying: 'Paying {name}',

    upiEnterAmount: 'Enter Rupee Amount:',

    upiZeroRupees: 'Zero rupees',

    upiRupees: '{amount} rupees',

    upiReviewPayment: 'Review Payment',

    upiCheckCarefully: 'Please Check Carefully',

    upiPayingTo: 'Paying to:',

    upiUpiId: 'UPI ID:',

    upiAmount: 'Amount:',

    upiSendingAlert: 'ℹ️ You are <strong>SENDING</strong> money from your bank account.',

    upiChangeAmount: 'Change Amount',

    upiEnterPracticePin: 'Enter Practice PIN',

    upiEnterUpiPin: 'Enter UPI PIN',

    upiTypePracticePin: 'Type practice PIN: <strong>1 2 3 4</strong>',

    upiPinDotsLabel: 'PIN entered digits',

    upiPinError: '❌ That was not 1234. No worries! Try typing 1 2 3 4.',

    upiKeypadLabel: 'PIN keypad',

    upiClearKey: 'Clear',

    upiConfirmKey: 'Confirm PIN',

    upiPaymentSuccessful: 'Payment Successful!',

    upiPaidTo: 'Paid to',

    upiSafetyRecap: '👍 You checked the name, verified the amount, and safely sent money. Well done!',

    upiStartNew: 'Start New Practice',

    upiToday: 'Today, {time}',

    upiCoachReset: 'Play balance reset to <strong>₹2,500</strong>. You are ready to practise!',

    upiCoachStep1: '<strong>Step 1:</strong> Tap a person to send play money to. Look at their name and UPI ID.',

    upiCoachStep2:
      '<strong>Step 2:</strong> Type how much you want to send to <strong>{name}</strong>. Always check the words below the amount.',

    upiCoachStep3:
      '<strong>Step 3: Check Carefully!</strong> Look at the name (<strong>{name}</strong>) and amount (<strong>₹{amount}</strong>). You are SENDING money from your bank.',

    upiCoachStep4:
      '<strong>Step 4: Enter Practice PIN.</strong> On real phones, never tell anyone your PIN. In this sandbox, type <strong>1 2 3 4</strong>.',

    upiCoachSuccess:
      '🎉 <strong>Payment Successful!</strong> You checked who you were paying, checked the amount, and entered the practice PIN. Outstanding job!',

    upiCoachWrongPin:
      '⚠️ That was not 1234. No worries! Tap <strong>C</strong> to clear, then type <strong>1 2 3 4</strong>.',

    upiAlertMinAmount: 'Please enter an amount of at least ₹1.',

    upiAlertTooMuch: 'You only have ₹{balance} play money. Enter a smaller amount.',

    upiAlertPinDigits: 'Please enter all 4 digits of your practice PIN.',

    upiScam1Title: 'Scam Scenario 1: Fake Refund Request',

    upiScam1Coach:
      '⚠️ <strong>Scam Spotter:</strong> A stranger says they overpaid you by accident and asks you to enter your PIN to get the refund. What should you do?',

    upiScam1Badge: 'Incoming Payment Request',

    upiScam1From: 'Unknown Caller (Rajesh Kumar):',

    upiScam1Message:
      '"Sir, I mistakenly sent ₹5,000 to your Google Pay! I sent you a collect request. Please enter your 4-digit UPI PIN now to receive your refund."',

    upiScam1Question: 'What is the Golden Rule here?',

    upiScam1Wrong: 'Enter PIN so I can receive the ₹5,000 refund',

    upiScam1Correct: 'Decline immediately! You NEVER enter a PIN to receive money!',

    upiScam1OnCorrect:
      '🌟 <strong>BRILLIANT!</strong> You remembered Golden Rule #1: You <strong>NEVER</strong> enter a UPI PIN to receive money. A PIN is ONLY for sending money out of your account!',

    upiScam1OnWrong:
      '🚨 <strong>STOP! Danger!</strong> If you enter your PIN, ₹5,000 will be STOLEN from your bank! Remember: You <em>never</em> type a PIN to receive money.',

    upiScam2Title: 'Scam Scenario 2: Scan QR to Receive Lottery',

    upiScam2Coach:
      '⚠️ <strong>Scam Spotter:</strong> You receive a message with a QR code promising ₹2,000 festival cashback.',

    upiScam2Badge: 'WhatsApp Lottery Message',

    upiScam2From: 'Festival Lottery Offer:',

    upiScam2Message:
      '"Congratulations! You won ₹2,000 cash. Open your UPI app and SCAN THIS QR CODE to receive the cash directly into your bank!"',

    upiScam2Question: 'What actually happens when you scan a QR code?',

    upiScam2Correct: 'Scanning a QR code always SENDS money out of my account. I will not scan!',

    upiScam2Wrong: 'Scanning a QR code receives money into my bank.',

    upiScam2OnCorrect:
      '🌟 <strong>PERFECT!</strong> Scanning a QR code is for PAYING money at a store or to a person. It NEVER receives money into your account.',

    upiScam2OnWrong:
      "🚨 <strong>DANGER!</strong> Scanning a QR code always makes a payment. Scammers use fake 'receive' QR codes to drain your account!",

    upiScam3Title: 'Scam Scenario 3: Urgent Bank KYC Threat',

    upiScam3Coach:
      '⚠️ <strong>Scam Spotter:</strong> You receive an SMS threatening that your bank account will be blocked today.',

    upiScam3Badge: 'Urgent SMS',

    upiScam3From: 'Alert from SBI-Bank-Notice:',

    upiScam3Message:
      '"Dear customer, your bank account will be BLOCKED in 2 hours due to pending KYC! Click http://sbi-kyc-verify-portal.top to update your ATM card and PIN immediately."',

    upiScam3Question: 'How can you tell this is a fake threat?',

    upiScam3Correct: 'Banks never threaten immediate blockage or ask for ATM PIN/password via SMS links!',

    upiScam3Wrong: 'Click the link fast before my account is blocked!',

    upiScam3OnCorrect:
      '🌟 <strong>EXCELLENT!</strong> Banks never send urgent threat links asking for card details or PINs. If you ever feel scared, call <strong>1930</strong> (National Cyber Helpline).',

    upiScam3OnWrong:
      "🚨 <strong>DON'T PANIC!</strong> Scammers use artificial panic and urgency ('blocked in 2 hours') to make people act without thinking. Real banks never do this!",

    upiShopTitle: 'Practice: Genuine Grocery Store Payment',

    upiShopCoach:
      '🛒 <strong>Positive Practice:</strong> You are buying ₹80 of groceries at Kirana Store. Tap to check merchant name and pay safely.',

    upiShopCounter: 'At the Grocery Store Counter',

    upiShopMerchant: 'Merchant QR Code shows: <strong>Kirana Grocery Store (Verified Merchant)</strong>',

    upiShopBill: 'Bill: ₹80',

    upiShopProceed: 'Proceed to Pay ₹80 Safely',

    upiShopCheck:
      'Check the shop name: <strong>Kirana Grocery Store</strong> and amount <strong>₹80</strong>. Tap Enter Practice PIN.',

    calmLabel: 'Calm moment: You are safe',

    calmBreathe: 'Breathe',

    calmBreatheLabel: 'Breathe gently',

    calmHelper: 'Helper',

    calmCallName: 'Call {name} ({phone})',

    timerMinutesLeft: 'About {minutes} minutes left.',
    timerOneMinuteLeft: 'About 1 minute left.',
    timerLessThanMinute: 'Less than a minute left.',
    timerEnded: 'This clock has reached zero.',
    timerHoursLeft: 'About {hours} h {minutes} min left.',

    timerOneDayLeft: 'About 1 day left.',
    timerDaysLeft: 'About {days} days left.',
    timerMinutesLeftShort: '{minutes} min left',
    timerOneMinuteLeftShort: '1 min left',
    timerLessThanMinuteShort: 'Under 1 min left',
    timerEndedShort: 'Ended',
    timerHoursLeftShort: '{hours} h {minutes} min left',
    timerOneDayLeftShort: '1 day left',
    timerDaysLeftShort: '{days} days left',
    dayToday: 'today',
    dayTomorrow: 'tomorrow',
    dayOn: 'on {date}',
    clockCovered: 'Clock covered',
    clockRealNote: 'The site may have set this limit, so its clock stays in view.',
    clockTitle: 'Countdown',
    clockOnlyTicking: 'Only the ticking is hidden, not the time.',
    clockShow: "Show the site's clock",
    clockUnsureNote: "The site's clock comes back when 2 minutes are left.",
    clockSaleNote: 'The shop says this offer ends {day}.',
    clockEventNote: 'This countdown ends {day}.',
    clockUnreadNote: 'The site has a ticking clock here. It is covered.',
    coverShow: 'Show',
    coverAdvert: 'Moving advert covered.',
    coverMoving: 'Moving part covered.',
    stillWorking: 'Checking what moves on this page...',
    stillNothing: 'Nothing is moving on this part of the page.',
    stillOne: 'Stopped 1 moving thing.',
    stillMany: 'Stopped {n} moving things.',
    stillLeftOne: '1 is still moving.',
    stillLeftMany: '{n} are still moving.',
    stillLive: 'Live numbers keep updating.',
    stillNoneFound: 'SUGAM found nothing to stop here.',
    cookieTitle: 'Cookie message',
    cookieHidden: 'The cookie message is hidden. No choice was made.',
    cookieShow: 'Show it',
    stillUndo: 'Let the page move again',
    stillRefreshNote:
      'Some parts will move again only after the page is refreshed. Anything you typed on it may be lost.',
    stillRefresh: 'Refresh the page',
    stillAbout:
      'Stops banners, adverts, videos and pictures that move by themselves. A ticking clock is covered and put in plain words. An exam, booking or payment limit stays in view. Cookie messages are hidden, and no choice is made.',
    stillAutoSave: 'Save my typed form answers on this device',
    stillSafety: 'On bank, payment and OTP pages, clocks are never touched.',

    wzName: 'Form Wizard',

    wzLauncher: 'Form Wizard ({n} questions)',

    wzLauncherLabel: 'Open Form Wizard: Answer questions one at a time',

    wzNoFields:
      'No form fields were found on this page. Navigate to an application or registration page to use the wizard.',

    wzCloseLabel: 'Close wizard',

    wzStartStep: 'Start: What you will need',

    wzItemsNeeded: 'Items you will need for this form:',

    wzWelcome: 'Welcome to Form Wizard',

    wzIntro:
      'This webpage has <b>{n} questions</b>. We will show you <b>one question at a time</b> in large, friendly text so you can complete it comfortably.',

    wzPromise:
      '🛡️ <b>SUGAM Promise:</b> SUGAM will help you fill the answers, but <b>SUGAM never submits forms</b>. You will review and tap submit on the website yourself.',

    wzCancel: 'Cancel',

    wzStartQ1: 'Start Question 1 →',

    wzPrivateEnter: '🔒 (Private - Enter on website)',

    wzNotAnswered: '(Not answered)',

    wzReviewHint: 'Review your details below. If anything needs changing, tap Change.',

    wzFillNote:
      "ℹ️ Your choices are already set on the website. When you tap <b>Fill into form</b>, SUGAM also places the answers you typed. <b>SUGAM never submits forms</b>. You will press the website's submit button.",

    wzFill: 'Fill into form ✓',

    wzPrivateTitle: 'Private Password or PIN',

    wzPrivateBody:
      "SUGAM never stores, reads, or touches private passwords, PINs, or OTPs. Please continue through the wizard. When finished, type your password directly into the website's own secure box.",

    wzDictate: 'Dictate',

    wzDictateLabel: 'Dictate answer with voice',

    wzDictateNote: 'Dictate uses the browser. It may send your voice to Google to turn it into text.',

    wzListening: 'Listening...',

    wzNoDictation: 'Speech dictation is not available in this browser window.',

    wzSaveLater: 'Save & finish later',

    wzReviewAnswers: 'Review answers →',

    wzNextQuestion: 'Next Question →',

    wzSaved: 'Your answers are saved. You can open Form Wizard anytime to continue.',

    wzRequired: '⚠️ Please answer this question to continue.',

    wzPhoneDigits: '⚠️ Your phone number needs 10 digits. You typed {typed}. Please add {more} more.',

    wzEmail: '⚠️ Please enter an email address with an @ and domain (e.g. name@example.com).',

    wzPincode: '⚠️ Pincode needs 6 digits. You typed {typed}. Add {more} more.',

    wzQuestion: 'Question',
    wzIntroOne:
      'This webpage has <b>1 question</b>. We will show it in large, friendly text so you can complete it comfortably.',
    wzChooseOne: 'Choose one answer',
    wzChooseAny: 'Choose all that apply',
    wzChooseRequired: '⚠️ Please choose an answer to continue.',
    wzYes: 'Yes',
    wzNo: 'No',
    wzFileTitle: 'Choose a file on the website',
    wzFileBody:
      "A web page cannot pick a file for you, and SUGAM never reads your files. Please continue through the wizard. When finished, use the website's own Choose file button.",
    wzFileEnter: '📎 (File - choose on website)',
    wzCaptchaTitle: 'Type this on the website',
    wzCaptchaBody:
      'The website shows letters or numbers in a picture to check that you are a person. Please continue. When finished, type them on the website yourself.',
    wzCaptchaEnter: '🔤 (Picture code - type on website)',
    wzPleaseCheck: 'The website did not keep these answers. Please check them on the page:',
    wzOtherFrame:
      'The form on this page comes from another website, so SUGAM cannot read it here. Open the form in its own tab, then try again.',
    wzCannotRun: 'Not available on this page',
    wzCustomTitle: 'Choose this on the website',
    wzCustomBody:
      "This is the website's own list or calendar, so SUGAM cannot choose for you. Please continue through the wizard. When finished, pick the option yourself on the website.",
    wzCustomEnter: '👆 (Choose on website)',
    wzInvalidValue: '⚠️ This does not look right: {why}',

    spMadeOnDevice: 'Made on this device. Nothing was sent to the internet.',

    translateDownloading: 'Getting the language pack for your device (one time only): {percent}%',

    translateUnavailable: 'This browser cannot translate on this computer.',

    translateNotHere: 'This browser cannot translate this page.',

    translateGetEnglish: 'Get English',

    ewTitle: 'Meaning',
    ewExample: 'Example:',
    ewListen: 'Listen',
    ewListenAria: 'Listen to the meaning of {word}',
    ewCloseAria: 'Close word meaning',
    ewLoading: 'Finding a simple meaning...',
    ewSourceLocal: 'On-device plain guide',
    ewNotFound: '"{word}" was not found in the offline dictionary. Tap Listen below to hear how it sounds.',
    ewNumberExplanation: 'In Indian words, this amount is {words}.'
  },

  hi: {
    appName: 'सुगम',
    appSubtitle: 'सरल यूआई, मार्गदर्शित कार्य और मनी अभ्यास',
    comfortSettings: 'सुविधा सेटिंग्स',
    turnOffAll: 'सभी मददगार बंद करें',
    turnOnAll: 'सभी मददगार चालू करें',
    statusOn: 'चालू',
    statusOff: 'बंद',
    help: 'मदद',
    options: 'विकल्प',
    close: 'बंद करें',
    back: 'पीछे',
    next: 'आगे',
    save: 'सहेजें',
    reset: 'रीसेट',
    disclaimerComputer:
      'यह सारांश कंप्यूटर द्वारा बनाया गया है और इसमें गलतियां हो सकती हैं। पैसे, स्वास्थ्य और कानूनी जानकारी के लिए मूल पेज अवश्य देखें।',
    disclaimerTranslation: 'कंप्यूटर अनुवाद। मूल पेज में राशि और तारीखों की जांच करें।',
    floatingTurnOff: 'सुगम चालू है: बंद करें',
    neverOnThisSite: 'इस वेबसाइट पर कभी न चलाएं',
    againOnThisSite: 'इस वेबसाइट पर फिर से चलाएं',
    pageCannotRun: 'SUGAM इस पेज पर नहीं चल सकता।',
    siteDisabled: 'इस वेबसाइट के लिए सुगम बंद है।',

    // Tiles
    tileStill: 'हिलना बंद करें',
    tileStillDesc: 'पेज पर कुछ भी अपने-आप नहीं हिलता, और उलटी गिनती आसान शब्दों में दिखती है।',
    tileFont: 'डिस्लेक्सिया अनुकूल फॉन्ट',
    tileFontDesc: 'स्पष्ट अक्षर और खुला-खुला स्पेस।',
    tileRuler: 'रीडिंग रूलर',
    tileRulerDesc: 'एक आसान पट्टी जो पढ़ते समय आपकी आंखों को राह दिखाती है।',
    tileBionic: 'बायोनिक पठन',
    tileBionicDesc: 'शब्दों के शुरुआती अक्षरों को गाढ़ा करें।',
    tileSummarise: 'झटपट पढ़ें',
    tileSummariseDesc: 'आसान चित्रों वाले छोटे और सरल कार्ड।',
    tileReadAloud: 'बोलकर सुनाएं',
    tileReadAloudDesc: 'पेज को आवाज़ में सुनें। पढ़ा जा रहा वाक्य रंग से दिखता है।',
    // Speak (spoken commands)
    tileVoice: 'बोलें',
    voReady: 'तैयारी हो रही है',
    voListening: 'SUGAM सुन रहा है। एक बात बोलें।',
    voFinished: 'मैंने बोल दिया',
    voAll: 'सभी दिखाएं',
    voHeard: 'SUGAM ने सुना: “{text}”',
    voMean: 'क्या आप यह चाहते हैं?',
    voAgain: 'फिर से बोलें',
    voMiss: 'SUGAM यह समझ नहीं पाया।',
    voMissTap: 'SUGAM यह समझ नहीं पाया। आप चित्र दबा सकते हैं।',
    voFailed: 'माइक शुरू नहीं हुआ। आप चित्र दबा सकते हैं।',
    voNoMicrophone: 'कोई माइक नहीं मिला। आप चित्र दबा सकते हैं।',
    voRefuse: 'SUGAM यह काम आवाज़ से नहीं करता। कृपया इसे खुद करें, या किसी भरोसेमंद व्यक्ति से पूछें।',
    voOffHere: 'बैंक, पेमेंट और पासवर्ड वाले पेज पर आवाज़ बंद रहती है। आप ब्राउज़र में ऊपर से SUGAM खोल सकते हैं।',
    voSugamOff: 'SUGAM बंद है।',
    voTurnOn: 'SUGAM चालू करें',
    voTurnOff: 'इसे बंद करें',
    voIsOn: '“{name}” चालू है।',
    voIsAlready: '“{name}” पहले से चालू है।',
    voIsOff: '“{name}” बंद है।',
    voUndo: 'पहले जैसा करें',
    voNoUndo: 'यहां वापस करने के लिए कुछ नहीं है।',
    voStopped: 'पढ़ना बंद हो गया है।',
    voIsBigger: 'पेज बड़ा हो गया है।',
    voBiggest: 'पेज पहले से सबसे बड़ा है।',
    voSizeBack: 'पेज पहले जितना हो गया है।',
    voAskOff: 'सब कुछ बंद करें?',
    voYesOff: 'हां, बंद करें',
    voNo: 'नहीं, रहने दें',
    voAllOff: 'सब कुछ बंद है।',
    voEasyPress: '“झटपट पढ़ें” खोलने के लिए बटन दबाएं।',
    voEasyOpen: 'झटपट पढ़ें खोलें',
    voHindiAlready: 'यह पेज पहले से हिंदी में है।',
    voHindiOnce: 'इस वेबसाइट पर अनुवाद के लिए ब्राउज़र को एक बार बटन दबाना ज़रूरी है।',
    voHindiGet: 'हिंदी लाएं',
    voEasy: 'झटपट पढ़ें',
    voBigger: 'बड़े अक्षर',
    voHindi: 'हिंदी में दिखाएं',
    voNumbers: 'रकम शब्दों में',
    voLetters: 'साफ अक्षर',
    voStopReading: 'पढ़ना बंद करें',
    voOff: 'सब बंद करें',
    vsTitle: 'SUGAM से बोलें',
    vsIntro: 'बटन दबाएं, एक बात बोलें, और मदद खुल जाएगी। इसे यहां एक बार तैयार करें।',
    vsStep1: '1. माइक की अनुमति दें',
    vsChoose: 'Chrome एक सवाल पूछेगा। पहला जवाब चुनें:',
    vsAllow: 'माइक की अनुमति दें',
    vsAllowed: 'माइक की अनुमति मिल गई है।',
    vsNotAllowed: 'माइक की अनुमति अभी नहीं मिली। बटन फिर से दबाएं और पहला जवाब चुनें।',
    vsBlocked:
      'Chrome ने SUGAM के लिए माइक रोक दिया है। पते की पट्टी के बाईं ओर का निशान दबाएं, माइक चालू करें और यह पेज दोबारा खोलें।',
    vsNone: 'इस कंप्यूटर पर कोई माइक नहीं मिला।',
    vsPrivate: 'इस बटन से बोले गए शब्द इसी कंप्यूटर पर समझे जाते हैं। वे न सहेजे जाते हैं, न कहीं भेजे जाते हैं।',
    vsStep2: '2. हर वेबसाइट पर बोलने का बटन दिखाएं',
    vsSites: 'इसके बिना, पहले पेज पर SUGAM खोलें। यह बटन बैंक, पेमेंट और पासवर्ड वाले पेज पर कभी नहीं आता।',
    vsSitesAllow: 'हर वेबसाइट पर दिखाएं',
    vsSitesDone: 'बोलने का बटन हर वेबसाइट पर है।',
    vsSitesNoMicrophone: 'हर वेबसाइट की अनुमति मिल गई है। माइक की अनुमति के बाद बोलने का बटन दिखेगा।',
    vsReady: 'तैयार है। कोई भी वेबसाइट खोलें और “बोलें” दबाएं।',
    vsShortcut: 'या कीबोर्ड पर {keys} दबाएं, और अपने शब्दों में बोलें।',
    vsReadyHere: 'तैयार है। कोई वेबसाइट खोलें, एक बार SUGAM खोलें, और “बोलें” दबाएं।',
    readPause: 'रोकें',
    readContinue: 'आगे पढ़ें',
    readStop: 'बंद करें',
    readNoText: 'यहाँ पढ़ने के लिए कोई टेक्स्ट नहीं मिला।',
    readNoVoice: 'हम {language} आवाज़ की सुविधा जोड़ रहे हैं।',
    readAddVoice:
      'आप Windows में भी आवाज़ जोड़ सकते हैं: Settings > Time & language > Speech > Manage voices > Add voices > Hindi. फिर ब्राउज़र बंद करके दोबारा खोलें।',
    readNoSound: 'आवाज़ शुरू नहीं हुई। कृपया देखें कि यह टैब म्यूट तो नहीं है।',
    readSecret: 'SUGAM पासवर्ड, कोड या कार्ड नंबर ज़ोर से नहीं पढ़ता।',
    tileFormWizard: 'फॉर्म सहायक',
    tileFormWizardDesc: 'एक बार में केवल एक आसान सवाल का जवाब दें।',
    tileTranslate: 'अनुवाद',
    tileTranslateDesc: 'हिंदी या अंग्रेजी में पढ़ें।',
    tileMoneyPractice: 'मनी अभ्यास',
    tileMoneyPracticeDesc: 'सुरक्षित यूपीआई अभ्यास और धोखाधड़ी (स्कैम) पहचानना सीखें।',
    tileExplainWord: 'इस शब्द का अर्थ',
    tileExplainWordDesc: 'किसी भी शब्द को दबाकर उसका सरल अर्थ देखें।',
    tileNumbersHelper: 'संख्या सहायक',
    tileNumbersHelperDesc: 'रुपये की रकम शब्दों में, कीमत के नीचे।',
    tileWhereWasI: 'मैं कहां था?',
    tileWhereWasIDesc: 'काम बीच में रुकने पर याद रखता है कि आप कहां थे।',

    // The panel: its frame, Comfort settings, Help and the options of each helper
    helpersOn: 'मददगार चालू',
    helpersOff: 'मददगार बंद',
    moreHelpers: 'और मददगार',
    backToTop: 'ऊपर वापस जाएं',
    helpersList: 'मददगार',
    statusOpen: 'खोलें',
    done: 'हो गया',
    optionsFor: '{name} के विकल्प',
    isNowOn: '{name} अब चालू है',
    isNowOff: '{name} अब बंद है',
    coTextSize: 'अक्षरों का आकार',
    coLineSpacing: 'लाइनों के बीच की जगह',
    coColours: 'पेज का रंग',
    coCream: 'क्रीम',
    coBlue: 'हल्का नीला',
    coGrey: 'हल्का स्लेटी',
    coClutter: 'पेज की फालतू चीज़ें',
    coHidePopups: 'पॉप-अप बैनर और चैट के गोले छिपाएं',
    coLeftAlign: 'हर लाइन बाईं ओर से शुरू करें',
    coAllSites: 'SUGAM को हर वेबसाइट पर अपने-आप चलाएं। Chrome आपसे अनुमति मांगेगा।',
    heIntro: 'आप सुरक्षित हैं। मदद पाने के आसान तरीके:',
    heHelper: 'भरोसेमंद मददगार',
    hePhoneSaved: 'फोन: {phone}',
    heCall: 'फोन करें',
    heMessage: 'संदेश भेजें',
    heCopyAbout: 'अपने मददगार को भेजने के लिए इस पेज की कुछ लाइनें कॉपी करें।',
    heCopy: 'पेज का टेक्स्ट कॉपी करें',
    heCopied: 'कॉपी हो गया। अब इसे संदेश में चिपका सकते हैं।',
    heNoText: 'SUGAM यह पेज नहीं पढ़ पाया।',
    heCopyTitle: 'मददगार को यह पेज दिखाएं',
    heCopyStart: 'मुझे इस पेज पर मदद चाहिए',
    heLine: 'साइबर हेल्पलाइन: 1930',
    heLineAbout:
      'अगर किसी ने आप पर PIN, OTP या पैसे देने का दबाव डाला है, तो 1930 पर फोन करें। भारत में यह कॉल मुफ़्त है।',
    heCall1930: '1930 पर फोन करें',
    hePhone: 'आपके मददगार का फोन नंबर',
    hePhoneExample: 'जैसे 9876543210',
    heSave: 'नंबर सहेजें',
    heSaved: 'नंबर सहेज लिया गया है।',
    heNeedsNumber: 'कृपया पहले नीचे फोन नंबर लिखें और सहेजें।',
    heSms: 'नमस्ते, मुझे इस वेब पेज पर मदद चाहिए।',
    opAbout: 'यह मददगार क्या करता है',
    opFont: 'पेज के अक्षरों को साफ आकार और ज़्यादा जगह देता है, ताकि उन्हें पहचानना आसान हो।',
    opFontChoose: 'अक्षर',
    opFontLexend: 'Lexend (साफ और खुले अक्षर)',
    opFontAtkinson: 'Atkinson Hyperlegible (हर अक्षर अलग दिखता है)',
    opFontDyslexic: 'OpenDyslexic (नीचे से मोटे अक्षर)',
    opFontSystem: 'इस कंप्यूटर के सादे अक्षर',
    opFontSpace: 'अक्षरों और शब्दों के बीच ज़्यादा जगह दें',
    opFontHindi: 'हिंदी के लिए Noto Sans Devanagari अक्षर इस्तेमाल होते हैं।',
    opRuler: 'जो लाइन आप पढ़ रहे हैं उस पर हल्के रंग की पट्टी दिखाता है और बाकी पेज धुंधला करता है, ताकि लाइन न छूटे।',
    opRulerHeight: 'पट्टी की ऊंचाई',
    opRulerDim: 'बाकी पेज कितना गहरा हो',
    opRulerColour: 'पट्टी का रंग',
    opLilac: 'हल्का बैंगनी',
    opYellow: 'हल्का पीला',
    opBlue: 'हल्का नीला',
    opGreen: 'हल्का हरा',
    opBionic: 'हर शब्द के पहले अक्षरों को गाढ़ा करता है।',
    opBionicHow: 'हर शब्द का कितना हिस्सा गाढ़ा हो',
    opLight: 'थोड़ा',
    opMedium: 'मध्यम',
    opStrong: 'ज़्यादा',
    opQuick: 'लंबे पेज की मुख्य बातें पेज के किनारे ज़्यादा से ज़्यादा 8 छोटे चित्र वाले कार्ड में दिखाता है।',
    opQuickPrivate: 'कार्ड इसी कंप्यूटर पर बनते हैं। पेज का टेक्स्ट कहीं नहीं भेजा जाता।',
    opQuickOpen: 'झटपट पढ़ें खोलें',
    opRead:
      'पेज को बोलकर सुनाता है और पढ़े जा रहे वाक्य पर निशान लगाता है। केवल इसी कंप्यूटर की आवाज़ें इस्तेमाल होती हैं, इसलिए टेक्स्ट कहीं नहीं भेजा जाता।',
    opSpeed: 'पढ़ने की गति',
    opSlow: 'धीमी',
    opNormal: 'सामान्य',
    opFast: 'तेज़',
    opPitch: 'आवाज़ कितनी ऊंची हो',
    opReadWords: 'रुपये की रकम शब्दों में बोलें (₹49,999 को “49 हज़ार 999 रुपये”)',
    opReadNow: 'यह पेज अभी सुनाएं',
    opForm: 'लंबे फॉर्म को एक बार में एक सवाल करके दिखाता है, बड़े बटनों के साथ। आप बोलकर भी जवाब दे सकते हैं।',
    opFormButton: 'फॉर्म वाले पेज पर फॉर्म सहायक का बटन दिखाएं',
    opFormSpeak: 'हर सवाल अपने-आप बोलकर सुनाएं',
    opFormSpaces: 'लंबे फोन और खाता नंबर छोटे हिस्सों में दिखाएं',
    opFormOpen: 'इस पेज पर फॉर्म सहायक खोलें',
    opFormSafe: 'SUGAM आपकी ओर से कभी फॉर्म नहीं भेजता, और पासवर्ड, PIN या OTP को कभी नहीं छूता।',
    opTranslate:
      'पेज के अंग्रेज़ी शब्दों को हिंदी में, या हिंदी को अंग्रेज़ी में बदलता है। यह इसी कंप्यूटर पर काम करता है, और बंद करने पर मूल शब्द वापस आ जाते हैं।',
    opTranslateTo: 'पेज को इस भाषा में बदलें',
    opMoney: 'नकली पैसों से UPI का सुरक्षित अभ्यास करने और पेमेंट की धोखाधड़ी को पहचानना सीखने की जगह।',
    opMoneyRule: 'पैसे पाने के लिए कभी UPI PIN नहीं डाला जाता। PIN केवल पैसे भेजने के लिए होता है।',
    opMoneyOpen: 'मनी अभ्यास खोलें',
    opWord: 'कठिन शब्द के पास उसका आसान अर्थ दिखाता है। इसे चालू करें, फिर पेज पर कोई भी शब्द चुनें।',
    opWordLanguage: 'अर्थ की भाषा',
    opWordSame: 'SUGAM की भाषा (अंग्रेज़ी या हिंदी)',
    opWordEnglish: 'हमेशा आसान अंग्रेज़ी',
    opNumbers: '₹1,000 या उससे ज़्यादा की रकम को संख्या के पास शब्दों में दिखाता है। पेज की संख्याएं वैसी ही रहती हैं।',
    opNumbersWords: 'रकम शब्दों में दिखाएं (₹1,50,000 को “1 लाख 50 हज़ार रुपये”)',
    opNumbersGroups: 'लंबे फोन और खाता नंबर छोटे हिस्सों में दिखाएं (98765 43210)',

    // Calm Moment
    wayTitle: 'रास्ता दिखाएं',
    wayMain: 'मुख्य हिस्से पर जाएं',
    wayOnPage: 'इस पेज पर',
    wayHere: 'आप यहां हैं',
    wayMore: 'और दिखाएं',
    wayNoHeadings: 'इस पेज पर चुनने के लिए कोई शीर्षक नहीं है।',
    waySearch: 'खोजें',
    wayHome: 'होम पेज',
    wayHow: 'यहां तक का रास्ता',
    wayHowWords: 'आपने जो पेज खोले, क्रम से',
    wayBack: 'वापस वहीं जाएं',
    wayWereHere: 'आप यहां थे:',
    wayHint: '“रास्ता दिखाएं” फिर देखने के लिए थोड़ा ऊपर जाएं।',
    wayMayLose: 'अभी यह पेज छोड़ने पर आपका लिखा हुआ मिट सकता है।',
    wayStay: 'यहीं रहें',
    wayLeave: 'पेज छोड़ें',
    takeABreak: 'थोड़ा रुकें',
    calmTitle: 'आप सुरक्षित हैं।',
    calmSubtitle: 'कुछ भी भेजा नहीं गया है। जितना समय चाहिए उतना लें।',
    breatheIn: 'धीरे से सांस अंदर लें...',
    breatheHold: 'सांस रोकें...',
    breatheOut: 'धीरे से सांस बाहर छोड़ें...',
    callHelper: 'मददगार को फोन करें',
    messageHelper: 'मददगार को संदेश भेजें',
    cyberHelpline: '1930 साइबर हेल्पलाइन पर कॉल करें',
    returnToPage: 'मैं वापस जाने को तैयार हूँ',

    // UPI Practice
    upiTitle: 'सुरक्षित यूपीआई और मनी अभ्यास',
    upiBalanceLabel: 'अभ्यास राशि:',
    upiPracticePinHint: 'आपका अभ्यास पिन है: 1234',
    upiSendMoney: 'पैसे भेजने का अभ्यास करें',
    upiScanQr: 'क्यूआर स्कैन का अभ्यास करें',
    upiPayBill: 'बिल भरने का अभ्यास करें',
    upiScamSpotter: 'स्कैम पकड़ो खेलें',
    upiRuleNeverPinToReceive: 'ज़रूरी नियम: पैसे प्राप्त करने के लिए कभी पिन नहीं डाला जाता!',
    upiRuleCheckNameAmount: 'ज़रूरी नियम: भुगतान से पहले नाम और राशि की जांच हमेशा करें।',
    upiWrongPin: 'यह पिन 1234 नहीं था। कोई बात नहीं! फिर से डालें: 1 2 3 4.',

    // Form Wizard
    wizardStartTitle: 'आपको क्या-क्या चाहिए होगा',
    wizardStepOf: 'कदम {current} / {total}',
    wizardCheckAnswers: 'अपने जवाब जांचें',
    wizardChange: 'बदलें',
    wizardSensitiveNotice:
      'यह एक निजी पासवर्ड या पिन है। सुगम निजी जानकारी कभी नहीं छूता। कृपया वेबसाइट के अपने सुरक्षित बॉक्स में टाइप करें।',
    wizardDoneHandoff:
      'आपके जवाब भर दिए गए हैं। अब वेबसाइट का सबमिट बटन स्वयं दबाएं। सुगम कभी अपने आप फॉर्म जमा नहीं करता।',

    // Help Dialog
    helpTitle: 'मदद चाहिए?',
    helpCaregiverContact: 'आपके भरोसेमंद मददगार:',
    helpNotSet: 'अभी कोई नंबर सहेजा नहीं गया है।',
    helpCopySummary: 'पेज का सरल सारांश कॉपी करें',
    helpSummaryCopied: 'सारांश कॉपी हो गया!',
    helpNationalHelpline: 'राष्ट्रीय साइबर अपराध हेल्पलाइन: 1930 (टोल फ्री)',

    spTitle: 'सुगम रीडर',

    spTabsLabel: 'पढ़ने के तरीके',

    spTabCards: 'आसान कार्ड',

    spRefreshCards: 'कार्ड फिर से बनाएं',

    spReadAll: 'सभी कार्ड सुनें',

    spLoading: 'आसान कार्ड बन रहे हैं...',

    spMemoryTitle: 'आप कहाँ थे',

    spMemoryIntro: 'सुगम आपके पेज याद रखता है, ताकि आराम के बाद आप भटकें नहीं।',

    spNoCards: 'अभी कोई सारांश कार्ड नहीं है।',

    spNoPage: 'कोई खुला वेब पेज नहीं मिला।',

    spCouldNotSummarise: 'इस पेज का सारांश नहीं बन सका।',

    spListen: 'सुनें',

    spListenCard: 'कार्ड {n} सुनें',

    spNoMemory: 'अभी कोई पेज याद नहीं रखा गया है।',

    spSavedAt: '{time} पर सहेजा गया',

    spResume: 'फिर से पढ़ें',

    upiSubtitle: 'खेल वाले पैसों से अभ्यास करें। असली धोखाधड़ी पहचानना सीखें।',

    upiResetMoney: 'अभ्यास के पैसे फिर से ₹2,500 करें',

    upiBackToBrowsing: 'ब्राउज़िंग पर वापस जाएं',

    upiGoldenRules: '3 सुनहरे नियम',

    upiRule1:
      '<strong>1. पैसे पाने के लिए कभी PIN न डालें:</strong> UPI PIN <em>सिर्फ</em> आपके बैंक से पैसे भेजने के लिए होता है।',

    upiRule2: '<strong>2. हमेशा नाम और रकम जाँचें:</strong> PIN डालने से पहले स्क्रीन देखें।',

    upiRule3:
      '<strong>3. रुकें। जाँचें। पूछें:</strong> अगर कोई जल्दी करवाए या डराए, तो फ़ोन काट दें और <strong>1930</strong> पर कॉल करें।',

    upiCoachName: 'कोच सुगम',

    upiCoachStatus: 'सुरक्षित अभ्यास में आपकी मदद के लिए',

    upiCoachWelcome:
      'स्वागत है! यह फ़ोन <strong>खेल वाले पैसे</strong> इस्तेमाल करता है। आपका अभ्यास PIN <strong>1 2 3 4</strong> है। शुरू करने के लिए नीचे एक गतिविधि चुनें।',

    upiListenCoach: 'कोच को सुनें',

    upiChooseMode: 'अभ्यास का तरीका चुनें:',

    upiModeSend: 'पैसे भेजें (सामान्य तरीका)',

    upiModeScam1: 'धोखा 1: "रिफ़ंड पाने के लिए PIN डालें"',

    upiModeScam2: 'धोखा 2: "लॉटरी पाने के लिए QR स्कैन करें"',

    upiModeScam3: 'धोखा 3: "बैंक KYC की धमकी"',

    upiModeShop: 'असली किराना दुकान पर भुगतान',

    upiPhoneLabel: 'अभ्यास UPI फ़ोन की स्क्रीन',

    upiDemoTag: 'अभ्यास UPI ऐप',

    upiHello: 'नमस्ते, राहुल!',

    upiPlayBalance: 'खेल के पैसे: ₹{amount}',

    upiWhoToPay: 'आप किसे पैसे देना चाहते हैं?',

    upiVerifiedShop: 'जाँची हुई दुकान',

    upiPayingSomeone: 'किसी को भुगतान',

    upiPaying: '{name} को भुगतान',

    upiEnterAmount: 'रुपये की रकम लिखें:',

    upiZeroRupees: 'शून्य रुपये',

    upiRupees: '{amount} रुपये',

    upiReviewPayment: 'भुगतान जाँचें',

    upiCheckCarefully: 'कृपया ध्यान से जाँचें',

    upiPayingTo: 'किसे भुगतान:',

    upiUpiId: 'UPI ID:',

    upiAmount: 'रकम:',

    upiSendingAlert: 'ℹ️ आप अपने बैंक खाते से पैसे <strong>भेज</strong> रहे हैं।',

    upiChangeAmount: 'रकम बदलें',

    upiEnterPracticePin: 'अभ्यास PIN डालें',

    upiEnterUpiPin: 'UPI PIN डालें',

    upiTypePracticePin: 'अभ्यास PIN लिखें: <strong>1 2 3 4</strong>',

    upiPinDotsLabel: 'डाले गए PIN अंक',

    upiPinError: '❌ यह 1234 नहीं था। कोई बात नहीं! 1 2 3 4 लिखकर देखें।',

    upiKeypadLabel: 'PIN कीपैड',

    upiClearKey: 'मिटाएं',

    upiConfirmKey: 'PIN पक्का करें',

    upiPaymentSuccessful: 'भुगतान सफल रहा!',

    upiPaidTo: 'भुगतान किया गया:',

    upiSafetyRecap: '👍 आपने नाम देखा, रकम जाँची, और सुरक्षित तरीके से पैसे भेजे। बहुत अच्छा!',

    upiStartNew: 'नया अभ्यास शुरू करें',

    upiToday: 'आज, {time}',

    upiCoachReset: 'खेल के पैसे फिर से <strong>₹2,500</strong> हो गए। अब आप अभ्यास के लिए तैयार हैं!',

    upiCoachStep1:
      '<strong>पहला कदम:</strong> जिसे खेल वाले पैसे भेजने हैं, उस व्यक्ति को दबाएं। उनका नाम और UPI ID देखें।',

    upiCoachStep2:
      '<strong>दूसरा कदम:</strong> लिखें कि आप <strong>{name}</strong> को कितने पैसे भेजना चाहते हैं। रकम के नीचे लिखे शब्द हमेशा जाँचें।',

    upiCoachStep3:
      '<strong>तीसरा कदम: ध्यान से जाँचें!</strong> नाम (<strong>{name}</strong>) और रकम (<strong>₹{amount}</strong>) देखें। आप अपने बैंक से पैसे भेज रहे हैं।',

    upiCoachStep4:
      '<strong>चौथा कदम: अभ्यास PIN डालें।</strong> असली फ़ोन पर अपना PIN कभी किसी को न बताएं। यहाँ <strong>1 2 3 4</strong> लिखें।',

    upiCoachSuccess:
      '🎉 <strong>भुगतान सफल रहा!</strong> आपने देखा कि किसे पैसे दे रहे हैं, रकम जाँची, और अभ्यास PIN डाला। बहुत बढ़िया!',

    upiCoachWrongPin:
      '⚠️ यह 1234 नहीं था। कोई बात नहीं! मिटाने के लिए <strong>C</strong> दबाएं, फिर <strong>1 2 3 4</strong> लिखें।',

    upiAlertMinAmount: 'कृपया कम से कम ₹1 की रकम लिखें।',

    upiAlertTooMuch: 'आपके पास सिर्फ ₹{balance} खेल के पैसे हैं। छोटी रकम लिखें।',

    upiAlertPinDigits: 'कृपया अपने अभ्यास PIN के चारों अंक डालें।',

    upiScam1Title: 'धोखा 1: नकली रिफ़ंड की माँग',

    upiScam1Coach:
      '⚠️ <strong>धोखा पहचानें:</strong> एक अनजान व्यक्ति कहता है कि उसने गलती से ज़्यादा पैसे भेज दिए, और पैसे लौटाने के लिए आपसे PIN डालने को कहता है। आपको क्या करना चाहिए?',

    upiScam1Badge: 'आया हुआ भुगतान अनुरोध',

    upiScam1From: 'अनजान कॉलर (राजेश कुमार):',

    upiScam1Message:
      '"सर, मैंने गलती से आपके Google Pay पर ₹5,000 भेज दिए! मैंने आपको एक अनुरोध भेजा है। पैसे वापस पाने के लिए अभी अपना 4 अंकों का UPI PIN डालें।"',

    upiScam1Question: 'यहाँ सुनहरा नियम क्या है?',

    upiScam1Wrong: '₹5,000 का रिफ़ंड पाने के लिए PIN डाल दूँ',

    upiScam1Correct: 'तुरंत मना करें! पैसे पाने के लिए कभी PIN नहीं डालते!',

    upiScam1OnCorrect:
      '🌟 <strong>शाबाश!</strong> आपको सुनहरा नियम 1 याद रहा: पैसे पाने के लिए UPI PIN <strong>कभी नहीं</strong> डालते। PIN सिर्फ अपने खाते से पैसे भेजने के लिए है!',

    upiScam1OnWrong:
      '🚨 <strong>रुकिए! खतरा!</strong> अगर आप PIN डालेंगे, तो आपके बैंक से ₹5,000 चोरी हो जाएंगे! याद रखें: पैसे पाने के लिए PIN <em>कभी नहीं</em> डालते।',

    upiScam2Title: 'धोखा 2: लॉटरी पाने के लिए QR स्कैन',

    upiScam2Coach:
      '⚠️ <strong>धोखा पहचानें:</strong> आपको एक संदेश मिलता है जिसमें QR कोड है और ₹2,000 त्योहार कैशबैक का वादा है।',

    upiScam2Badge: 'WhatsApp लॉटरी संदेश',

    upiScam2From: 'त्योहार लॉटरी ऑफ़र:',

    upiScam2Message:
      '"बधाई हो! आपने ₹2,000 जीते हैं। अपना UPI ऐप खोलें और पैसे सीधे बैंक में पाने के लिए यह QR कोड स्कैन करें!"',

    upiScam2Question: 'QR कोड स्कैन करने पर असल में क्या होता है?',

    upiScam2Correct: 'QR कोड स्कैन करने से हमेशा मेरे खाते से पैसे जाते हैं। मुझे स्कैन नहीं करना है!',

    upiScam2Wrong: 'QR कोड स्कैन करने से मेरे बैंक में पैसे आते हैं।',

    upiScam2OnCorrect:
      '🌟 <strong>बिल्कुल सही!</strong> QR कोड स्कैन करना दुकान पर या किसी व्यक्ति को पैसे देने के लिए होता है। इससे आपके खाते में पैसे कभी नहीं आते।',

    upiScam2OnWrong:
      '🚨 <strong>खतरा!</strong> QR कोड स्कैन करने से हमेशा भुगतान होता है। धोखेबाज़ "पैसे पाने" वाले नकली QR कोड से आपका खाता खाली कर देते हैं!',

    upiScam3Title: 'धोखा 3: बैंक KYC की धमकी',

    upiScam3Coach:
      '⚠️ <strong>धोखा पहचानें:</strong> आपको एक SMS मिलता है जिसमें धमकी है कि आज आपका बैंक खाता बंद हो जाएगा।',

    upiScam3Badge: 'ज़रूरी SMS',

    upiScam3From: 'SBI-Bank-Notice से चेतावनी:',

    upiScam3Message:
      '"प्रिय ग्राहक, KYC बाकी होने के कारण आपका बैंक खाता 2 घंटे में बंद हो जाएगा! अपना ATM कार्ड और PIN तुरंत अपडेट करने के लिए http://sbi-kyc-verify-portal.top पर क्लिक करें।"',

    upiScam3Question: 'आप कैसे जानेंगे कि यह नकली धमकी है?',

    upiScam3Correct: 'बैंक कभी तुरंत खाता बंद करने की धमकी नहीं देते, और SMS लिंक से ATM PIN या पासवर्ड नहीं माँगते!',

    upiScam3Wrong: 'खाता बंद होने से पहले जल्दी लिंक पर क्लिक करूँ!',

    upiScam3OnCorrect:
      '🌟 <strong>बहुत बढ़िया!</strong> बैंक कभी डराने वाले लिंक भेजकर कार्ड या PIN की जानकारी नहीं माँगते। अगर कभी डर लगे, तो <strong>1930</strong> (राष्ट्रीय साइबर हेल्पलाइन) पर कॉल करें।',

    upiScam3OnWrong:
      '🚨 <strong>घबराइए मत!</strong> धोखेबाज़ झूठी जल्दी ("2 घंटे में बंद") दिखाकर लोगों से बिना सोचे काम करवाते हैं। असली बैंक ऐसा कभी नहीं करते!',

    upiShopTitle: 'अभ्यास: असली किराना दुकान पर भुगतान',

    upiShopCoach:
      '🛒 <strong>अच्छा अभ्यास:</strong> आप किराना दुकान से ₹80 का सामान खरीद रहे हैं। दुकान का नाम जाँचने और सुरक्षित भुगतान के लिए दबाएं।',

    upiShopCounter: 'किराना दुकान के काउंटर पर',

    upiShopMerchant: 'दुकान का QR कोड दिखाता है: <strong>Kirana Grocery Store (जाँची हुई दुकान)</strong>',

    upiShopBill: 'बिल: ₹80',

    upiShopProceed: '₹80 सुरक्षित तरीके से दें',

    upiShopCheck:
      'दुकान का नाम <strong>Kirana Grocery Store</strong> और रकम <strong>₹80</strong> जाँचें। फिर "अभ्यास PIN डालें" दबाएं।',

    calmLabel: 'शांत पल: आप सुरक्षित हैं',

    calmBreathe: 'साँस लें',

    calmBreatheLabel: 'धीरे से साँस लें',

    calmHelper: 'सहायक',

    calmCallName: '{name} को कॉल करें ({phone})',

    timerMinutesLeft: 'लगभग {minutes} मिनट बचे हैं।',
    timerOneMinuteLeft: 'लगभग 1 मिनट बचा है।',
    timerLessThanMinute: 'एक मिनट से कम बचा है।',
    timerEnded: 'यह घड़ी शून्य पर पहुँच गई है।',
    timerHoursLeft: 'लगभग {hours} घंटे {minutes} मिनट बचे हैं।',

    timerOneDayLeft: 'लगभग 1 दिन बचा है।',
    timerDaysLeft: 'लगभग {days} दिन बचे हैं।',
    timerMinutesLeftShort: '{minutes} मिनट बचे',
    timerOneMinuteLeftShort: '1 मिनट बचा',
    timerLessThanMinuteShort: '1 मिनट से कम बचा',
    timerEndedShort: 'समय खत्म',
    timerHoursLeftShort: '{hours} घंटे {minutes} मिनट बचे',
    timerOneDayLeftShort: '1 दिन बचा',
    timerDaysLeftShort: '{days} दिन बचे',
    dayToday: 'आज',
    dayTomorrow: 'कल',
    dayOn: '{date} को',
    clockCovered: 'घड़ी ढकी है',
    clockRealNote: 'यह सीमा वेबसाइट की हो सकती है, इसलिए घड़ी दिखती रहेगी।',
    clockTitle: 'उलटी गिनती',
    clockOnlyTicking: 'सिर्फ़ घड़ी का चलना छिपाया है, समय नहीं।',
    clockShow: 'वेबसाइट की घड़ी दिखाएँ',
    clockUnsureNote: 'वेबसाइट की घड़ी 2 मिनट बचने पर फिर दिखेगी।',
    clockSaleNote: 'दुकान के अनुसार यह ऑफर {day} खत्म होगा।',
    clockEventNote: 'यह गिनती {day} खत्म होगी।',
    clockUnreadNote: 'यहाँ वेबसाइट की एक चलती घड़ी है। वह ढकी है।',
    coverShow: 'दिखाएँ',
    coverAdvert: 'हिलता विज्ञापन ढका है।',
    coverMoving: 'हिलता हिस्सा ढका है।',
    stillWorking: 'देख रहे हैं कि इस पेज पर क्या हिल रहा है...',
    stillNothing: 'पेज के इस हिस्से में कुछ नहीं हिल रहा।',
    stillOne: '1 हिलती चीज़ रोकी गई।',
    stillMany: '{n} हिलती चीज़ें रोकी गईं।',
    stillLeftOne: '1 अभी भी हिल रही है।',
    stillLeftMany: '{n} अभी भी हिल रही हैं।',
    stillLive: 'लाइव आँकड़े अपडेट होते रहेंगे।',
    stillNoneFound: 'सुगम को यहाँ रोकने लायक कुछ नहीं मिला।',
    cookieTitle: 'कुकी संदेश',
    cookieHidden: 'कुकी संदेश छिपा दिया गया है। कोई विकल्प नहीं चुना गया।',
    cookieShow: 'दिखाएँ',
    stillUndo: 'पेज को फिर से हिलने दें',
    stillRefreshNote: 'कुछ हिस्से पेज दोबारा खोलने पर ही हिलेंगे। पेज पर लिखी बातें मिट सकती हैं।',
    stillRefresh: 'पेज दोबारा खोलें',
    stillAbout:
      'अपने-आप हिलने वाले बैनर, विज्ञापन, वीडियो और चित्र रोकता है। चलती घड़ी ढकी जाती है और समय आसान शब्दों में दिखता है। परीक्षा, बुकिंग या भुगतान की समय सीमा दिखती रहती है। कुकी संदेश छिपाए जाते हैं, और कोई विकल्प नहीं चुना जाता।',
    stillAutoSave: 'मेरे लिखे फ़ॉर्म के जवाब इस डिवाइस पर सहेजें',
    stillSafety: 'बैंक, भुगतान और OTP पेज की घड़ियों को कभी नहीं बदला जाता।',

    wzName: 'फ़ॉर्म विज़ार्ड',

    wzLauncher: 'फ़ॉर्म विज़ार्ड ({n} सवाल)',

    wzLauncherLabel: 'फ़ॉर्म विज़ार्ड खोलें: एक बार में एक सवाल',

    wzNoFields: 'इस पेज पर कोई फ़ॉर्म नहीं मिला। विज़ार्ड इस्तेमाल करने के लिए किसी आवेदन या पंजीकरण पेज पर जाएं।',

    wzCloseLabel: 'विज़ार्ड बंद करें',

    wzStartStep: 'शुरुआत: आपको क्या चाहिए होगा',

    wzItemsNeeded: 'इस फ़ॉर्म के लिए आपको ये चीज़ें चाहिए:',

    wzWelcome: 'फ़ॉर्म विज़ार्ड में स्वागत है',

    wzIntro:
      'इस पेज पर <b>{n} सवाल</b> हैं। हम आपको बड़े और साफ़ अक्षरों में <b>एक बार में एक सवाल</b> दिखाएंगे, ताकि आप आराम से भर सकें।',

    wzPromise:
      '🛡️ <b>सुगम का वादा:</b> सुगम उत्तर भरने में मदद करेगा, लेकिन <b>सुगम कभी फ़ॉर्म जमा नहीं करता</b>। आप खुद जाँचकर वेबसाइट पर सबमिट दबाएंगे।',

    wzCancel: 'रद्द करें',

    wzStartQ1: 'पहला सवाल शुरू करें →',

    wzPrivateEnter: '🔒 (निजी - वेबसाइट पर खुद भरें)',

    wzNotAnswered: '(उत्तर नहीं दिया)',

    wzReviewHint: 'नीचे अपनी जानकारी देखें। कुछ बदलना हो तो "बदलें" दबाएं।',

    wzFillNote:
      'ℹ️ आपके चुने हुए विकल्प वेबसाइट पर लग चुके हैं। जब आप <b>फ़ॉर्म में भरें</b> दबाएंगे, सुगम आपके लिखे हुए उत्तर भी डाल देगा। <b>सुगम कभी फ़ॉर्म जमा नहीं करता</b>। सबमिट बटन आप खुद दबाएंगे।',

    wzFill: 'फ़ॉर्म में भरें ✓',

    wzPrivateTitle: 'निजी पासवर्ड या PIN',

    wzPrivateBody:
      'सुगम निजी पासवर्ड, PIN या OTP कभी नहीं सहेजता, पढ़ता या छूता। विज़ार्ड में आगे बढ़ते रहें। आख़िर में अपना पासवर्ड सीधे वेबसाइट के अपने सुरक्षित खाने में लिखें।',

    wzDictate: 'बोलकर लिखें',

    wzDictateLabel: 'उत्तर बोलकर लिखें',

    wzDictateNote: 'बोलकर लिखने के लिए ब्राउज़र आपकी आवाज़ Google को भेज सकता है।',

    wzListening: 'सुन रहा है...',

    wzNoDictation: 'इस ब्राउज़र में बोलकर लिखने की सुविधा नहीं है।',

    wzSaveLater: 'सहेजें और बाद में पूरा करें',

    wzReviewAnswers: 'उत्तर जाँचें →',

    wzNextQuestion: 'अगला सवाल →',

    wzSaved: 'आपके उत्तर सहेज लिए गए। आगे भरने के लिए फ़ॉर्म विज़ार्ड कभी भी खोलें।',

    wzRequired: '⚠️ आगे बढ़ने के लिए कृपया इस सवाल का उत्तर दें।',

    wzPhoneDigits: '⚠️ फ़ोन नंबर में 10 अंक चाहिए। आपने {typed} लिखे। {more} और जोड़ें।',

    wzEmail: '⚠️ कृपया @ और डोमेन वाला ईमेल पता लिखें (जैसे name@example.com)।',

    wzPincode: '⚠️ पिनकोड में 6 अंक चाहिए। आपने {typed} लिखे। {more} और जोड़ें।',

    wzQuestion: 'सवाल',
    wzIntroOne: 'इस पेज पर <b>1 सवाल</b> है। हम इसे बड़े और साफ़ अक्षरों में दिखाएंगे, ताकि आप आराम से भर सकें।',
    wzChooseOne: 'एक उत्तर चुनें',
    wzChooseAny: 'जो लागू हों वे सब चुनें',
    wzChooseRequired: '⚠️ आगे बढ़ने के लिए कृपया एक उत्तर चुनें।',
    wzYes: 'हाँ',
    wzNo: 'नहीं',
    wzFileTitle: 'वेबसाइट पर फ़ाइल चुनें',
    wzFileBody:
      'कोई वेब पेज आपके लिए फ़ाइल नहीं चुन सकता, और SUGAM आपकी फ़ाइलें कभी नहीं पढ़ता। कृपया विज़ार्ड में आगे बढ़ें। अंत में वेबसाइट के अपने फ़ाइल चुनें बटन का उपयोग करें।',
    wzFileEnter: '📎 (फ़ाइल - वेबसाइट पर चुनें)',
    wzCaptchaTitle: 'इसे वेबसाइट पर लिखें',
    wzCaptchaBody:
      'वेबसाइट तस्वीर में कुछ अक्षर या अंक दिखाती है, ताकि पता चले कि आप इंसान हैं। कृपया आगे बढ़ें। अंत में इन्हें वेबसाइट पर खुद लिखें।',
    wzCaptchaEnter: '🔤 (तस्वीर वाला कोड - वेबसाइट पर लिखें)',
    wzPleaseCheck: 'वेबसाइट ने ये उत्तर नहीं रखे। कृपया इन्हें पेज पर जाँचें:',
    wzOtherFrame:
      'इस पेज का फ़ॉर्म किसी दूसरी वेबसाइट का है, इसलिए SUGAM इसे यहाँ नहीं पढ़ सकता। फ़ॉर्म को अलग टैब में खोलें और फिर कोशिश करें।',
    wzCannotRun: 'इस पेज पर उपलब्ध नहीं',
    wzCustomTitle: 'इसे वेबसाइट पर चुनें',
    wzCustomBody:
      'यह वेबसाइट की अपनी सूची या कैलेंडर है, इसलिए SUGAM आपके लिए नहीं चुन सकता। कृपया विज़ार्ड में आगे बढ़ें। अंत में वेबसाइट पर खुद विकल्प चुनें।',
    wzCustomEnter: '👆 (वेबसाइट पर चुनें)',
    wzInvalidValue: '⚠️ यह सही नहीं लग रहा: {why}',

    spMadeOnDevice: 'इसी डिवाइस पर बना। इंटरनेट पर कुछ नहीं भेजा गया।',

    translateDownloading: 'आपके डिवाइस के लिए भाषा पैक आ रहा है (सिर्फ एक बार): {percent}%',

    translateUnavailable: 'यह ब्राउज़र इस कंप्यूटर पर अनुवाद नहीं कर सकता।',

    translateNotHere: 'यह ब्राउज़र इस पेज का अनुवाद नहीं कर सकता।',

    translateGetEnglish: 'अंग्रेज़ी लाएं',

    ewTitle: 'सरल अर्थ',
    ewExample: 'उदाहरण:',
    ewListen: 'सुनें',
    ewListenAria: '"{word}" का अर्थ सुनें',
    ewCloseAria: 'शब्द का अर्थ बंद करें',
    ewLoading: 'सरल अर्थ खोजा जा रहा है...',
    ewSourceLocal: 'इसी डिवाइस पर सरल मार्गदर्शिका',
    ewNotFound: '"{word}" ऑफ़लाइन शब्दकोश में नहीं मिला। इसे सुनने के लिए नीचे "सुनें" दबाएं।',
    ewNumberExplanation: 'भारतीय शब्दों में यह राशि {words} है।'
  }
};

const SugamI18n = {
  currentLang: 'en',

  setLanguage(lang) {
    if (SUGAM_TRANSLATIONS[lang]) {
      this.currentLang = lang;
    }
  },

  /**
   * Fills elements marked up for translation under `root`:
   * data-i18n (text), data-i18n-html (bundled strings with markup), and
   * data-i18n-aria-label, data-i18n-placeholder and data-i18n-title (attributes).
   */
  translatePage(root = document) {
    root.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = this.get(el.dataset.i18n);
    });
    // Only for SUGAM's own bundled strings that contain <strong>/<em>; never for page or user text.
    root.querySelectorAll('[data-i18n-html]').forEach((el) => {
      el.innerHTML = this.get(el.dataset.i18nHtml);
    });
    for (const attr of ['aria-label', 'placeholder', 'title']) {
      root.querySelectorAll(`[data-i18n-${attr}]`).forEach((el) => {
        el.setAttribute(attr, this.get(el.getAttribute(`data-i18n-${attr}`)));
      });
    }
    if (root.documentElement) root.documentElement.lang = this.currentLang;
  },

  get(key, replacements = {}) {
    const langDict = SUGAM_TRANSLATIONS[this.currentLang] || SUGAM_TRANSLATIONS.en;
    let text = langDict[key] || SUGAM_TRANSLATIONS.en[key] || key;
    for (const [placeholder, val] of Object.entries(replacements)) {
      text = text.replace(new RegExp(`\\{${placeholder}\\}`, 'g'), val);
    }
    return text;
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SUGAM_TRANSLATIONS, SugamI18n };
}
