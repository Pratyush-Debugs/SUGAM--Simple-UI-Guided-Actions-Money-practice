/**
 * SUGAM - Sensitive Page & Field Detector
 * Enforces non-negotiable security & privacy rules:
 * - Detects banking, payment, and sensitive authentication domains.
 * - Detects password, OTP, PIN, CVV, and credit card fields.
 * - Ensures SUGAM NEVER stores, logs, sends, or auto-fills sensitive values.
 */

const SUGAM_SENSITIVE_DOMAINS = [
  // Major Indian Banks
  'onlinesbi.sbi',
  'sbi.co.in',
  'hdfcbank.com',
  'icicibank.com',
  'axisbank.com',
  'kotak.com',
  'pnbindia.in',
  'bankofbaroda.in',
  'canarabank.com',
  'unionbankofindia.co.in',
  'indusind.com',
  'yesbank.in',
  'idbibank.in',
  'idfcfirstbank.com',
  'federalbank.co.in',
  'rblbank.com',
  'centralbankofindia.co.in',
  'bankofindia.co.in',
  'indianbank.in',

  // Payment Gateways & UPI Apps
  'paytm.com',
  'phonepe.com',
  'pay.google.com',
  'bhimupi.org.in',
  'razorpay.com',
  'billdesk.com',
  'ccavenue.com',
  'cashfree.com',
  'payu.in',
  'cred.club',
  'mobikwik.com',
  'freecharge.in',
  'airtel.in/bank',
  'npci.org.in',

  // Government Tax & Identity Portals
  'incometax.gov.in',
  'uidai.gov.in',
  'myaadhaar.uidai.gov.in',
  'epfindia.gov.in'
];

const SensitiveDetector = {
  /**
   * Checks if a given URL or hostname belongs to a known banking/financial service.
   */
  isSensitiveDomain(urlOrHostname) {
    if (!urlOrHostname) return false;
    let hostname = urlOrHostname;
    try {
      if (urlOrHostname.includes('://')) {
        hostname = new URL(urlOrHostname).hostname;
      }
    } catch {
      // keep as string
    }

    hostname = hostname.toLowerCase();
    // Since 2025 the banks of India have their own ending: sbi.bank.in, hdfc.bank.in.
    if (/(^|\.)bank\.in$/.test(hostname)) return true;
    return SUGAM_SENSITIVE_DOMAINS.some((domain) => hostname === domain || hostname.endsWith('.' + domain));
  },

  /** Takes out the PIN code of a postal address, which is not a secret. A "UPI PIN code" stays. */
  withoutPostalPin(words) {
    if (/(^|[^a-z])(upi|atm|card|sms|otp|login|security|secret|verification|4[ -]?digit)([^a-z]|$)/.test(words)) {
      return words;
    }
    return words.replace(/(postal|area|zip)[\s_-]*pin(?![a-z])|(?<![a-z])pin[\s_-]*code/g, ' ');
  },

  /**
   * Checks if a DOM input element is sensitive (password, OTP, PIN, card, CVV).
   */
  isSensitiveField(element) {
    if (!element) return false;
    // Not "instanceof HTMLElement": fields inside a frame belong to that frame's own HTMLElement.
    if (typeof element.getAttribute !== 'function') return false;

    const tag = (element.tagName || '').toLowerCase();
    if (tag !== 'input' && tag !== 'textarea') return false;

    const type = (element.getAttribute('type') || 'text').toLowerCase();
    if (type === 'password') return true;

    const autocomplete = (element.getAttribute('autocomplete') || '').toLowerCase();
    const sensitiveAutocompletes = [
      'current-password',
      'new-password',
      'one-time-code',
      'cc-number',
      'cc-csc',
      'cc-exp',
      'cc-exp-month',
      'cc-exp-year'
    ];
    // Some sites put "one-time-code" or "new-password" on ordinary boxes only to stop the browser
    // suggesting old answers. A box plainly named mobile, phone or email is not a secret; anything that
    // also mentions a code or a check stays private, and the keyword check below still applies.
    const ownName = `${element.getAttribute('name') || ''} ${element.getAttribute('id') || ''}`.toLowerCase();
    const plainContactBox =
      /mobile|phone|e-?mail/.test(ownName) &&
      !/code|verif|otp|token|pass|secret|pin/.test(ownName) &&
      /^(one-time-code|new-password)$/.test(autocomplete.trim());
    if (!plainContactBox && sensitiveAutocompletes.some((val) => autocomplete.includes(val))) {
      return true;
    }

    // Inspect name, id, placeholder, and aria-label
    const checkString = this.withoutPostalPin(
      [
        element.getAttribute('name') || '',
        element.getAttribute('id') || '',
        element.getAttribute('placeholder') || '',
        element.getAttribute('aria-label') || ''
      ]
        .join(' ')
        .toLowerCase()
    );

    const sensitiveKeywords = [
      'otp',
      'one-time',
      'onetime',
      'pin',
      'cvv',
      'cvc',
      'password',
      'passwd',
      'cardnumber',
      'card-number',
      'card_num',
      'secret',
      'security-code'
    ];

    return sensitiveKeywords.some((keyword) => {
      // Avoid false matches like "shopping" matching "pin"
      const regex = new RegExp(`(^|[^a-z])${keyword}([^a-z]|$)`, 'i');
      return regex.test(checkString);
    });
  },

  /**
   * The stricter rule for voice: no Speak button on bank, payment and password pages.
   * Only boxes that can be seen count, as many sites keep a hidden sign-in box on every page.
   */
  isVoiceOff(doc = document, url = window.location.href) {
    const { hostname, pathname } = new URL(url);
    if (this.isSensitiveDomain(hostname)) return true;
    if (/(^|[./])(net-?banking|i-?banking|payments?|pay|checkout|upi)([./]|$)/i.test(hostname + pathname)) return true;
    const isSeen = (el) => (el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : true);
    return [...doc.querySelectorAll('input, textarea')].some((el) => this.asksForSecret(el) && isSeen(el));
  },

  /** Also knows names written together, such as txtOTP or userMpin, and the words of the box's label. */
  asksForSecret(element) {
    const attribute = (name) => element.getAttribute(name) || '';
    const type = attribute('type').toLowerCase();
    if (type === 'password') return true;
    if (/^(hidden|submit|button|checkbox|radio|image|reset|file)$/.test(type)) return false;
    if (/\bcc-|current-password/.test(attribute('autocomplete'))) return true;
    const text = [
      ...['name', 'id', 'placeholder', 'aria-label'].map(attribute),
      ...[...(element.labels || [])].map((label) => label.textContent)
    ]
      .join(' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase();
    const words = this.withoutPostalPin(text).replace(/[^\p{L}\p{M}]+/gu, ' ');
    return /(^| )(txt|user|sms|enter|login|mobile|upi|atm|card)?([mt]?pin|otp|cvv|cvc|passwd|password|passcode)( |$)|one time (password|code)|card ?(number|num|no)( |$)|ओटीपी|पासवर्ड/.test(
      words
    );
  },

  /**
   * Checks if the current document is sensitive.
   * Returns { isSensitive: boolean, reason: string }
   */
  isSensitivePage() {
    if (typeof window === 'undefined' || !window.location) {
      return { isSensitive: false, reason: '' };
    }

    if (this.isSensitiveDomain(window.location.hostname)) {
      return {
        isSensitive: true,
        reason: 'Financial, banking, or government payment domain.'
      };
    }

    // Check if there are password or OTP fields in the page
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    if (passwordInputs.length > 0) {
      return {
        isSensitive: true,
        reason: 'Page contains password fields.'
      };
    }

    const allInputs = document.querySelectorAll('input');
    for (const input of allInputs) {
      if (this.isSensitiveField(input)) {
        return {
          isSensitive: true,
          reason: 'Page contains sensitive authentication or payment fields.'
        };
      }
    }

    return { isSensitive: false, reason: '' };
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SensitiveDetector, SUGAM_SENSITIVE_DOMAINS };
}
