/**
 * SUGAM - On-Device Plain-Language Word Glossary (5.5 Explain This Word)
 * Follows W3C COGA and Easy-to-Read guidelines:
 * - Short, everyday 5th-grade explanations in English, Hindi, and Odia.
 * - Covers government welfare, banking/UPI, cyber safety, legal, and form jargon.
 * - Runs 100% locally on-device with zero network access required.
 */

const SUGAM_WORD_GLOSSARY = [
  {
    key: 'aadhaar',
    aliases: ['aadhar', 'uid', 'uidai', 'आधार', 'ଆଧାର'],
    en: {
      meaning: 'A 12-digit ID number for people living in India.',
      example: 'Bring your Aadhaar card to prove who you are.'
    },
    hi: {
      meaning: 'भारत में रहने वाले लोगों के लिए 12 अंकों का पहचान नंबर।',
      example: 'अपनी पहचान दिखाने के लिए आधार कार्ड साथ लाएं।'
    },
    or: {
      meaning: 'ଭାରତରେ ରହୁଥିବା ଲୋକଙ୍କ ପାଇଁ 12 ଅଙ୍କର ପରିଚୟ ନମ୍ବର।',
      example: 'ଆପଣଙ୍କ ପରିଚୟ ଦେଖାଇବା ପାଇଁ ଆଧାର କାର୍ଡ ଆଣନ୍ତୁ।'
    }
  },
  {
    key: 'pan',
    aliases: ['pan card', 'permanent account number', 'पैन'],
    en: {
      meaning: 'A 10-character tax ID card used for banks and income tax.',
      example: 'Banks ask for your PAN card when opening a new account.'
    },
    hi: {
      meaning: 'बैंक और टैक्स के काम के लिए 10 अक्षर-अंकों का पहचान कार्ड।',
      example: 'नया बैंक खाता खोलने पर बैंक पैन कार्ड मांगते हैं।'
    },
    or: {
      meaning: 'ବ୍ୟାଙ୍କ ଓ ଟିକସ କାମ ପାଇଁ 10 ଅକ୍ଷର-ଅଙ୍କର ପରିଚୟ କାର୍ଡ।',
      example: 'ନୂଆ ବ୍ୟାଙ୍କ ଖାତା ଖୋଲିବା ବେଳେ ବ୍ୟାଙ୍କ ପ୍ୟାନ୍ କାର୍ଡ ମାଗେ।'
    }
  },
  {
    key: 'kyc',
    aliases: ['know your customer', 're-kyc', 'केवाईसी', 'କେୱାଇସି'],
    en: {
      meaning: 'Checking your ID card and address so a bank knows it is really you.',
      example: 'Visit your bank branch to update your KYC details.'
    },
    hi: {
      meaning: 'बैंक द्वारा आपके पहचान पत्र और पते की जांच करना।',
      example: 'अपनी KYC जानकारी अपडेट करने के लिए बैंक शाखा जाएं।'
    },
    or: {
      meaning: 'ଆପଣଙ୍କ ପରିଚୟ ପତ୍ର ଓ ଠିକଣା ବ୍ୟାଙ୍କ ଦ୍ୱାରା ଯାଞ୍ଚ କରିବା।',
      example: 'ଆପଣଙ୍କ KYC ତଥ୍ୟ ଅପଡେଟ୍ କରିବାକୁ ବ୍ୟାଙ୍କ ଶାଖାକୁ ଯାଆନ୍ତୁ।'
    }
  },
  {
    key: 'otp',
    aliases: ['one time password', 'one-time password', 'ओटीपी', 'ଓଟିପି'],
    en: {
      meaning: 'A secret code sent to your phone for one use. Never share it with anyone.',
      example: 'Do not read your OTP out loud to a caller.'
    },
    hi: {
      meaning: 'आपके फ़ोन पर आया एक बार का गुप्त कोड। इसे किसी को न बताएं।',
      example: 'फ़ोन पर किसी को भी अपना OTP न बताएं।'
    },
    or: {
      meaning: 'ଆପଣଙ୍କ ଫୋନକୁ ଆସୁଥିବା ଏକକାଳୀନ ଗୁପ୍ତ କୋଡ୍। ଏହା କାହାକୁ କୁହନ୍ତୁ ନାହିଁ।',
      example: 'ଫୋନରେ କାହାକୁ ନିଜ OTP କୁହନ୍ତୁ ନାହିଁ।'
    }
  },
  {
    key: 'pin',
    aliases: ['upi pin', 'atm pin', 'mpin', 'पिन', 'ପିନ୍'],
    en: {
      meaning: 'Your secret 4 or 6 digit number to send money or unlock a card. You never need a PIN to receive money.',
      example: 'Only type your UPI PIN when you are sending money.'
    },
    hi: {
      meaning: 'पैसे भेजने या कार्ड खोलने का आपका गुप्त 4 या 6 अंकों का नंबर। पैसे पाने के लिए PIN कभी नहीं डालते।',
      example: 'पैसे भेजते समय ही अपना UPI PIN डालें।'
    },
    or: {
      meaning: 'ଟଙ୍କା ପଠାଇବା ବା କାର୍ଡ ଖୋଲିବା ପାଇଁ 4 କିମ୍ବା 6 ଅଙ୍କର ଗୁପ୍ତ ନମ୍ବର। ଟଙ୍କା ପାଇବାକୁ PIN ଦରକାର ହୁଏ ନାହିଁ।',
      example: 'କେବଳ ଟଙ୍କା ପଠାଇବା ବେଳେ ନିଜ UPI PIN ଦିଅନ୍ତୁ।'
    }
  },
  {
    key: 'upi',
    aliases: ['unified payments interface', 'यूपीआई', 'ୟୁପିଆଇ'],
    en: {
      meaning: 'A fast phone system to send or receive money between bank accounts.',
      example: 'You can pay at a grocery shop using UPI.'
    },
    hi: {
      meaning: 'फ़ोन से एक बैंक खाते से दूसरे खाते में तुरंत पैसे भेजने का तरीका।',
      example: 'आप किराने की दुकान पर UPI से पैसे दे सकते हैं।'
    },
    or: {
      meaning: 'ଫୋନ୍ ଦ୍ୱାରା ଗୋଟିଏ ବ୍ୟାଙ୍କ ଖାତାରୁ ଅନ୍ୟ ଖାତାକୁ ତୁରନ୍ତ ଟଙ୍କା ପଠାଇବାର ବ୍ୟବସ୍ଥା।',
      example: 'ଆପଣ ଦୋକାନରେ UPI ମାଧ୍ୟମରେ ଟଙ୍କା ଦେଇପାରିବେ।'
    }
  },
  {
    key: 'cvv',
    aliases: ['cvc', 'card verification value'],
    en: {
      meaning: 'The secret 3-digit number on the back of your bank card. Keep it private.',
      example: 'Never share your card number or CVV on a phone call.'
    },
    hi: {
      meaning: 'आपके बैंक कार्ड के पीछे लिखा 3 अंकों का गुप्त नंबर। इसे किसी को न दिखाएं।',
      example: 'फ़ोन कॉल पर कभी अपना कार्ड नंबर या CVV न बताएं।'
    },
    or: {
      meaning: 'ଆପଣଙ୍କ ବ୍ୟାଙ୍କ କାର୍ଡ ପଛରେ ଥିବା 3 ଅଙ୍କର ଗୁପ୍ତ ନମ୍ବର। ଏହାକୁ ଗୁପ୍ତ ରଖନ୍ତୁ।',
      example: 'ଫୋନ୍ କଲରେ କେବେ କାର୍ଡ ନମ୍ବର ବା CVV କୁହନ୍ତୁ ନାହିଁ।'
    }
  },
  {
    key: 'ifsc',
    aliases: ['ifsc code'],
    en: {
      meaning: 'An 11-character code that identifies your exact bank branch.',
      example: 'Your bank passbook prints your branch IFSC code on the first page.'
    },
    hi: {
      meaning: '11 अक्षरों और अंकों का कोड जो आपकी बैंक शाखा की पहचान बताता है।',
      example: 'आपकी पासबुक के पहले पन्ने पर IFSC कोड लिखा होता है।'
    },
    or: {
      meaning: '11 ଅକ୍ଷର-ଅଙ୍କର କୋଡ୍ ଯାହା ଆପଣଙ୍କ ବ୍ୟାଙ୍କ ଶାଖାକୁ ଚିହ୍ନାଏ।',
      example: 'ଆପଣଙ୍କ ପାସବୁକର ପ୍ରଥମ ପୃଷ୍ଠାରେ IFSC କୋଡ୍ ଲେଖାଥାଏ।'
    }
  },
  {
    key: 'beneficiary',
    aliases: ['beneficiaries', 'लाभार्थी', 'ହିତାଧିକାରୀ'],
    en: {
      meaning: 'The person who receives money, a pension, or a benefit.',
      example: 'The money goes straight to the beneficiary bank account.'
    },
    hi: {
      meaning: 'वह व्यक्ति जिसे पैसे, पेंशन या सरकारी मदद मिलती है।',
      example: 'पैसा सीधे लाभार्थी के बैंक खाते में जाता है।'
    },
    or: {
      meaning: 'ଯେଉଁ ବ୍ୟକ୍ତିଙ୍କୁ ଟଙ୍କା, ପେନସନ କିମ୍ବା ସରକାରୀ ସହାୟତା ମିଳେ।',
      example: 'ଟଙ୍କା ସିଧାସଳଖ ହିତାଧିକାରୀଙ୍କ ବ୍ୟାଙ୍କ ଖାତାକୁ ଯାଏ।'
    }
  },
  {
    key: 'pension',
    aliases: ['pensions', 'pensioner', 'पेंशन', 'ପେନସନ'],
    en: {
      meaning: 'Regular money paid each month to older people or people who qualify for support.',
      example: 'The monthly pension helps pay for food and medicine.'
    },
    hi: {
      meaning: 'बुजुर्गों या पात्र लोगों को हर महीने मिलने वाली नियमित सहायता राशि।',
      example: 'हर महीने मिलने वाली पेंशन से खाने और दवा का खर्च चलता है।'
    },
    or: {
      meaning: 'ବୟସ୍କ କିମ୍ବା ଯୋଗ୍ୟ ଲୋକଙ୍କୁ ପ୍ରତି ମାସରେ ମିଳୁଥିବା ନିୟମିତ ସହାୟତା ଟଙ୍କା।',
      example: 'ମାସିକ ପେନସନ ଖାଦ୍ୟ ଓ ଔଷଧ ଖର୍ଚ୍ଚରେ ସାହାଯ୍ୟ କରେ।'
    }
  },
  {
    key: 'subsidy',
    aliases: ['subsidies', 'सब्सिडी'],
    en: {
      meaning: 'Money the government pays so things like gas, food, or power cost less for you.',
      example: 'The gas subsidy is sent to your bank account.'
    },
    hi: {
      meaning: 'सरकार की तरफ से मिलने वाली छूट या आर्थिक मदद ताकि सामान सस्ता पड़े।',
      example: 'गैस सब्सिडी का पैसा आपके बैंक खाते में आता है।'
    },
    or: {
      meaning: 'ସରକାର ଦେଉଥିବା ଆର୍ଥିକ ସହାୟତା ଯାହାଦ୍ୱାରା ଜିନିଷର ଦାମ୍ କମ୍ ପଡ଼େ।',
      example: 'ଗ୍ୟାସ୍ ସବସିଡି ଟଙ୍କା ଆପଣଙ୍କ ବ୍ୟାଙ୍କ ଖାତାକୁ ଆସେ।'
    }
  },
  {
    key: 'eligible',
    aliases: ['eligibility', 'ineligible', 'पात्र', 'ଯୋଗ୍ୟ'],
    en: {
      meaning: 'Meeting the rules needed to get a service, job, or help.',
      example: 'Check if you are eligible before filling out the form.'
    },
    hi: {
      meaning: 'किसी योजना, सेवा या मदद को पाने के नियमों पर खरा उतरना।',
      example: 'फ़ॉर्म भरने से पहले जांच लें कि आप पात्र हैं या नहीं।'
    },
    or: {
      meaning: 'କୌଣସି ଯୋଜନା, ସେବା ବା ସହାୟତା ପାଇବା ପାଇଁ ନିୟମ ଅନୁଯାୟୀ ଯୋଗ୍ୟ ହେବା।',
      example: 'ଫର୍ମ ପୂରଣ କରିବା ପୂର୍ବରୁ ଆପଣ ଯୋଗ୍ୟ କି ନାହିଁ ଦେଖନ୍ତୁ।'
    }
  },
  {
    key: 'applicant',
    aliases: ['applicants', 'application', 'apply', 'आवेदक', 'ଆବେଦନକାରୀ'],
    en: {
      meaning: 'The person who is asking for something by filling out a form.',
      example: 'Write the applicant full name clearly in the first box.'
    },
    hi: {
      meaning: 'वह व्यक्ति जो फ़ॉर्म भरकर किसी सेवा या मदद की मांग कर रहा है।',
      example: 'पहले खाने में आवेदक का पूरा नाम साफ़ लिखें।'
    },
    or: {
      meaning: 'ଯେଉଁ ବ୍ୟକ୍ତି ଫର୍ମ ପୂରଣ କରି କୌଣସି ସେବା ବା ସହାୟତା ପାଇଁ ଆବେଦନ କରୁଛନ୍ତି।',
      example: 'ପ୍ରଥମ ଘରେ ଆବେଦନକାରୀଙ୍କ ପୂରା ନାମ ସ୍ପଷ୍ଟ ଭାବରେ ଲେଖନ୍ତୁ।'
    }
  },
  {
    key: 'certificate',
    aliases: ['certificates', 'certification', 'प्रमाणपत्र', 'ପ୍ରମାଣପତ୍ର'],
    en: {
      meaning: 'An official paper that proves a fact, like your age, income, or disability.',
      example: 'Keep a copy of your disability certificate ready.'
    },
    hi: {
      meaning: 'एक सरकारी या पक्का कागज़ जो आपकी बात साबित करता है, जैसे उम्र या आय।',
      example: 'अपने दिव्यांगता प्रमाणपत्र की एक कॉपी तैयार रखें।'
    },
    or: {
      meaning: 'ଏକ ସରକାରୀ କାଗଜ ଯାହା ଆପଣଙ୍କ ବୟସ, ଆୟ ବା ଭିନ୍ନକ୍ଷମତା ପରି ତଥ୍ୟ ପ୍ରମାଣ କରେ।',
      example: 'ଆପଣଙ୍କ ଭିନ୍ନକ୍ଷମତା ପ୍ରମାଣପତ୍ରର ଏକ କପି ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ।'
    }
  },
  {
    key: 'disability',
    aliases: ['disabilities', 'disabled', 'divyang', 'दिव्यांगता', 'ଭିନ୍ନକ୍ଷମ'],
    en: {
      meaning: 'A body, sight, hearing, or learning difference that can make some daily tasks harder.',
      example: 'People with a disability can get extra support and tools.'
    },
    hi: {
      meaning: 'शरीर, देखने, सुनने या समझने में ऐसी स्थिति जिससे रोज़ के कुछ काम कठिन हो सकते हैं।',
      example: 'दिव्यांग व्यक्तियों को विशेष सहायता और सुविधाएं मिलती हैं।'
    },
    or: {
      meaning: 'ଶରୀର, ଦେଖିବା, ଶୁଣିବା ବା ବୁଝିବାରେ ଏପରି ଅବସ୍ଥା ଯାହା ଦୈନନ୍ଦିନ କାମକୁ କଷ୍ଟକର କରିପାରେ।',
      example: 'ଭିନ୍ନକ୍ଷମ ବ୍ୟକ୍ତିମାନେ ବିଶେଷ ସହାୟତା ପାଇପାରିବେ।'
    }
  },
  {
    key: 'empowerment',
    aliases: ['empower', 'empowered', 'सशक्तिकरण'],
    en: {
      meaning: 'Giving people the tools, rights, and support to live independently.',
      example: 'This department works for the empowerment of citizens.'
    },
    hi: {
      meaning: 'लोगों को अपने पैरों पर खड़े होने के लिए अधिकार और मदद देना।',
      example: 'यह विभाग नागरिकों के सशक्तिकरण के लिए काम करता है।'
    },
    or: {
      meaning: 'ଲୋକଙ୍କୁ ସ୍ୱାବଲମ୍ବୀ ହେବା ପାଇଁ ଅଧିକାର ଓ ସହାୟତା ଦେବା।',
      example: 'ଏହି ବିଭାଗ ନାଗରିକଙ୍କ ସଶକ୍ତିକରଣ ପାଇଁ କାମ କରେ।'
    }
  },
  {
    key: 'ministry',
    aliases: ['department', 'मंत्रालय'],
    en: {
      meaning: 'A main office of the government that looks after one big area like health or education.',
      example: 'The Ministry of Health shared the new notice.'
    },
    hi: {
      meaning: 'सरकार का मुख्य विभाग जो स्वास्थ्य या शिक्षा जैसे किसी एक बड़े काम को देखता है।',
      example: 'स्वास्थ्य मंत्रालय ने यह नया संदेश जारी किया।'
    },
    or: {
      meaning: 'ସରକାରଙ୍କ ମୁଖ୍ୟ କାର୍ଯ୍ୟାଳୟ ଯାହା ସ୍ୱାସ୍ଥ୍ୟ ବା ଶିକ୍ଷା ପରି ଗୋଟିଏ ବଡ଼ ବିଭାଗ ଦେଖେ।',
      example: 'ସ୍ୱାସ୍ଥ୍ୟ ମନ୍ତ୍ରାଳୟ ଏହି ନୂଆ ସୂଚନା ଜାରି କରିଛି।'
    }
  },
  {
    key: 'scheme',
    aliases: ['yojana', 'योजना', 'ଯୋଜନା'],
    en: {
      meaning: 'An official government plan to help people with money, housing, food, or care.',
      example: 'The pension scheme gives ₹1,500 every month.'
    },
    hi: {
      meaning: 'लोगों की मदद के लिए सरकार द्वारा बनाया गया कार्यक्रम या योजना।',
      example: 'पेंशन योजना से हर महीने ₹1,500 मिलते हैं।'
    },
    or: {
      meaning: 'ଲୋକଙ୍କୁ ସାହାଯ୍ୟ କରିବା ପାଇଁ ସରକାରଙ୍କ ଦ୍ୱାରା ତିଆରି ଯୋଜନା।',
      example: 'ପେନସନ ଯୋଜନା ପ୍ରତି ମାସରେ ₹1,500 ଦିଏ।'
    }
  },
  {
    key: 'passbook',
    aliases: ['bank passbook', 'पासबुक', 'ପାସବୁକ୍'],
    en: {
      meaning: 'A small bank book that lists the money coming into and going out of your account.',
      example: 'Bring your bank passbook to check your account number.'
    },
    hi: {
      meaning: 'बैंक की छोटी किताब जिसमें आपके खाते में आए और गए पैसों का हिसाब लिखा होता है।',
      example: 'अपना खाता नंबर देखने के लिए बैंक पासबुक साथ लाएं।'
    },
    or: {
      meaning: 'ବ୍ୟାଙ୍କର ଛୋଟ ବହି ଯେଉଁଥିରେ ଆପଣଙ୍କ ଖାତାର ଜମା ଓ ଖର୍ଚ୍ଚ ହିସାବ ଲେଖାଥାଏ।',
      example: 'ଆପଣଙ୍କ ଖାତା ନମ୍ବର ଦେଖିବା ପାଇଁ ବ୍ୟାଙ୍କ ପାସବୁକ୍ ଆଣନ୍ତୁ।'
    }
  },
  {
    key: 'grievance',
    aliases: ['grievances', 'complaint', 'शिकायत'],
    en: {
      meaning: 'A formal complaint when something went wrong or a service did not work.',
      example: 'You can file a grievance if your payment did not arrive.'
    },
    hi: {
      meaning: 'कोई काम गलत होने या सेवा न मिलने पर की जाने वाली औपचारिक शिकायत।',
      example: 'अगर आपका पैसा नहीं आया तो आप शिकायत दर्ज कर सकते हैं।'
    },
    or: {
      meaning: 'କୌଣସି କାମ ଭୁଲ୍ ହେଲେ ବା ସେବା ନ ମିଳିଲେ କରାଯାଉଥିବା ଆନୁଷ୍ଠାନିକ ଅଭିଯୋଗ।',
      example: 'ଟଙ୍କା ନ ପହଞ୍ଚିଲେ ଆପଣ ଅଭିଯୋଗ ଦାଖଲ କରିପାରିବେ।'
    }
  },
  {
    key: 'disbursement',
    aliases: ['disburse', 'disbursed'],
    en: {
      meaning: 'Sending out or paying money from an office or bank.',
      example: 'Pension disbursement happens in the first week of the month.'
    },
    hi: {
      meaning: 'किसी कार्यालय या बैंक से लाभार्थियों को पैसा भेजना या बांटना।',
      example: 'पेंशन की राशि महीने के पहले हफ्ते में भेजी जाती है।'
    },
    or: {
      meaning: 'କୌଣସି କାର୍ଯ୍ୟାଳୟ ବା ବ୍ୟାଙ୍କରୁ ଲୋକଙ୍କୁ ଟଙ୍କା ପଠାଇବା ବା ବଣ୍ଟନ କରିବା।',
      example: 'ମାସର ପ୍ରଥମ ସପ୍ତାହରେ ପେନସନ ଟଙ୍କା ପଠାଯାଏ।'
    }
  },
  {
    key: 'verification',
    aliases: ['verify', 'verified', 'verifying', 'सत्यापन', 'ଯାଞ୍ଚ'],
    en: {
      meaning: 'Checking that details or documents are real and correct.',
      example: 'Wait for document verification before your form is approved.'
    },
    hi: {
      meaning: 'यह जांचना कि दी गई जानकारी या कागज़ात सही और असली हैं।',
      example: 'फ़ॉर्म मंज़ूर होने से पहले कागज़ों का सत्यापन होगा।'
    },
    or: {
      meaning: 'ଦିଆଯାଇଥିବା ତଥ୍ୟ ବା କାଗଜପତ୍ର ସତ ଓ ଠିକ୍ ଅଛି କି ନାହିଁ ଯାଞ୍ଚ କରିବା।',
      example: 'ଫର୍ମ ମଞ୍ଜୁର ହେବା ପୂର୍ବରୁ କାଗଜପତ୍ର ଯାଞ୍ଚ ହେବ।'
    }
  },
  {
    key: 'authentication',
    aliases: ['authenticate', 'two-factor', '2fa', 'mfa'],
    en: {
      meaning: 'Proving you are the real owner of an account, often with a password and a phone code.',
      example: 'Two-step authentication keeps strangers out of your account.'
    },
    hi: {
      meaning: 'यह साबित करना कि खाता आपका ही है, जैसे पासवर्ड और फ़ोन कोड से।',
      example: 'दो-चरणीय सुरक्षा आपके खाते को सुरक्षित रखती है।'
    },
    or: {
      meaning: 'ଖାତା ଆପଣଙ୍କର ବୋଲି ପ୍ରମାଣ କରିବା, ଯେପରି ପାସୱାର୍ଡ ଓ ଫୋନ୍ କୋଡ୍ ଦ୍ୱାରା।',
      example: 'ଦୁଇ-ସ୍ତରୀୟ ଯାଞ୍ଚ ଆପଣଙ୍କ ଖାତାକୁ ସୁରକ୍ଷିତ ରଖେ।'
    }
  },
  {
    key: 'authorization',
    aliases: ['authorisation', 'authorize', 'authorise', 'authorized', 'authorised'],
    en: {
      meaning: 'Official permission to do something or use an account.',
      example: 'Never give someone else authorization to move your money.'
    },
    hi: {
      meaning: 'किसी काम को करने या खाते का उपयोग करने की पक्की अनुमति।',
      example: 'किसी अनजान व्यक्ति को पैसे निकालने की अनुमति न दें।'
    },
    or: {
      meaning: 'କୌଣସି କାମ କରିବା ବା ଖାତା ବ୍ୟବହାର କରିବାର ଆନୁଷ୍ଠାନିକ ଅନୁମତି।',
      example: 'ଅଜଣା ଲୋକଙ୍କୁ ଟଙ୍କା ଉଠାଇବାର ଅନୁମତି ଦିଅନ୍ତୁ ନାହିଁ।'
    }
  },
  {
    key: 'consent',
    aliases: ['permission'],
    en: {
      meaning: 'Saying yes clearly after knowing what will happen.',
      example: 'Apps must ask for your consent before sharing your data.'
    },
    hi: {
      meaning: 'पूरी बात समझकर अपनी साफ़ सहमति या मंज़ूरी देना।',
      example: 'आपकी जानकारी साझा करने से पहले आपकी सहमति ज़रूरी है।'
    },
    or: {
      meaning: 'ସବୁ କଥା ବୁଝି ସ୍ପଷ୍ଟ ଭାବରେ ହଁ ବା ସମ୍ମତି ଦେବା।',
      example: 'ଆପଣଙ୍କ ତଥ୍ୟ ବାଣ୍ଟିବା ପୂର୍ବରୁ ଆପଣଙ୍କ ସମ୍ମତି ଦରକାର।'
    }
  },
  {
    key: 'mandatory',
    aliases: ['compulsory', 'required', 'requisite', 'अनिवार्य', 'ବାଧ୍ୟତାମୂଳକ'],
    en: {
      meaning: 'Something you must do or fill in. You cannot skip it.',
      example: 'Boxes with a red star * are mandatory.'
    },
    hi: {
      meaning: 'ऐसी चीज़ जिसे करना या भरना ज़रूरी है। इसे छोड़ा नहीं जा सकता।',
      example: 'लाल तारे (*) वाले खाने भरना अनिवार्य है।'
    },
    or: {
      meaning: 'ଯାହା କରିବା ବା ପୂରଣ କରିବା ନିହାତି ଦରକାର। ଏହାକୁ ଛାଡ଼ିହେବ ନାହିଁ।',
      example: 'ଲାଲ୍ ତାରା (*) ଥିବା ଘରଗୁଡ଼ିକ ପୂରଣ କରିବା ବାଧ୍ୟତାମୂଳକ।'
    }
  },
  {
    key: 'optional',
    aliases: ['वैकल्पिक'],
    en: {
      meaning: 'Your choice. You can leave this blank if you want.',
      example: 'The middle name box is optional.'
    },
    hi: {
      meaning: 'आपकी मर्ज़ी पर है। चाहें तो इसे खाली छोड़ सकते हैं।',
      example: 'फ़ॉर्म में मध्य नाम का खाना वैकल्पिक है।'
    },
    or: {
      meaning: 'ଆପଣଙ୍କ ଇଚ୍ଛା ଉପରେ ନିର୍ଭର। ଚାହିଁଲେ ଏହାକୁ ଖାଲି ଛାଡ଼ିପାରିବେ।',
      example: 'ମଧ୍ୟ ନାମ ଘରଟି ବୈକଳ୍ପିକ ଅଟେ।'
    }
  },
  {
    key: 'attestation',
    aliases: ['attested', 'self-attested', 'self attested'],
    en: {
      meaning: 'Signing a copy of your document (or getting an officer to sign) to say it is true.',
      example: 'Self-attested means you write your signature on the photocopy.'
    },
    hi: {
      meaning: 'फ़ोटोकॉपी पर खुद के या किसी अधिकारी के हस्ताक्षर करके उसे सही बताना।',
      example: 'स्व-सत्यापित का मतलब है कॉपी पर अपने खुद के हस्ताक्षर करना।'
    },
    or: {
      meaning: 'ଫଟୋକପି ଉପରେ ନିଜର ବା କୌଣସି ଅଧିକାରୀଙ୍କ ଦସ୍ତଖତ କରି ତାହା ସତ ବୋଲି ପ୍ରମାଣ କରିବା।',
      example: 'ସ୍ୱ-ପ୍ରମାଣିତ ଅର୍ଥ କପି ଉପରେ ଆପଣ ନିଜେ ଦସ୍ତଖତ କରିବେ।'
    }
  },
  {
    key: 'affidavit',
    aliases: ['sworn statement'],
    en: {
      meaning: 'A written promise signed in front of a legal officer saying your facts are true.',
      example: 'Some offices ask for an affidavit if a name spelling differs.'
    },
    hi: {
      meaning: 'अधिकारी के सामने हस्ताक्षर किया हुआ लिखित बयान कि आपकी बात सच है।',
      example: 'नाम की वर्तनी बदलने पर कभी-कभी शपथ पत्र मांगा जाता है।'
    },
    or: {
      meaning: 'ଆଇନ ଅଧିକାରୀଙ୍କ ଆଗରେ ଦସ୍ତଖତ ହୋଇଥିବା ଲିଖିତ ଶପଥ ପତ୍ର ଯେ ଆପଣଙ୍କ ତଥ୍ୟ ସତ।',
      example: 'ନାମ ବନାନ ଅଲଗା ଥିଲେ କେବେ କେବେ ଶପଥ ପତ୍ର ମଗାଯାଏ।'
    }
  },
  {
    key: 'domicile',
    aliases: ['residence certificate'],
    en: {
      meaning: 'The state or place where you permanently live.',
      example: 'A domicile certificate proves which state you live in.'
    },
    hi: {
      meaning: 'वह राज्य या जगह जहाँ आप स्थायी रूप से रहते हैं।',
      example: 'निवास प्रमाणपत्र यह साबित करता है कि आप किस राज्य के निवासी हैं।'
    },
    or: {
      meaning: 'ଯେଉଁ ରାଜ୍ୟ ବା ସ୍ଥାନରେ ଆପଣ ସ୍ଥାୟୀ ଭାବରେ ରୁହନ୍ତି।',
      example: 'ଆବାସିକ ପ୍ରମାଣପତ୍ର ଆପଣ କେଉଁ ରାଜ୍ୟର ବାସିନ୍ଦା ତାହା ପ୍ରମାଣ କରେ।'
    }
  },
  {
    key: 'nominee',
    aliases: ['nomination'],
    en: {
      meaning: 'A trusted family member you name to receive your bank money if something happens to you.',
      example: 'Always add a trusted nominee to your savings account.'
    },
    hi: {
      meaning: 'परिवार का वह भरोसेमंद व्यक्ति जिसे आपके बाद खाते का पैसा मिले।',
      example: 'अपने बचत खाते में हमेशा किसी भरोसेमंद नॉमिनी का नाम जोड़ें।'
    },
    or: {
      meaning: 'ପରିବାରର ଜଣେ ବିଶ୍ୱସ୍ତ ବ୍ୟକ୍ତି ଯାହାଙ୍କୁ ଆପଣଙ୍କ ପରେ ଖାତାର ଟଙ୍କା ମିଳିବ।',
      example: 'ଆପଣଙ୍କ ସଞ୍ଚୟ ଖାତାରେ ସବୁବେଳେ ଜଣେ ନୋମିନି ଯୋଡ଼ନ୍ତୁ।'
    }
  },
  {
    key: 'debit',
    aliases: ['debited', 'withdrawal', 'withdraw'],
    en: {
      meaning: 'Money taken OUT of your bank account.',
      example: 'A ₹500 debit means ₹500 left your account.'
    },
    hi: {
      meaning: 'आपके बैंक खाते से पैसे का बाहर निकलना या कटना।',
      example: '₹500 डेबिट का मतलब है आपके खाते से ₹500 कटे हैं।'
    },
    or: {
      meaning: 'ଆପଣଙ୍କ ବ୍ୟାଙ୍କ ଖାତାରୁ ଟଙ୍କା କଟିବା ବା ବାହାରିଯିବା।',
      example: '₹500 ଡେବିଟ୍ ଅର୍ଥ ଆପଣଙ୍କ ଖାତାରୁ ₹500 କଟିଛି।'
    }
  },
  {
    key: 'credit',
    aliases: ['credited', 'deposit', 'deposited'],
    en: {
      meaning: 'Money added INTO your bank account.',
      example: 'A ₹1,500 credit means ₹1,500 came into your account.'
    },
    hi: {
      meaning: 'आपके बैंक खाते में पैसे का आना या जमा होना।',
      example: '₹1,500 क्रेडिट का मतलब है आपके खाते में ₹1,500 आए हैं।'
    },
    or: {
      meaning: 'ଆପଣଙ୍କ ବ୍ୟାଙ୍କ ଖାତାରେ ଟଙ୍କା ଆସିବା ବା ଜମା ହେବା।',
      example: '₹1,500 କ୍ରେଡିଟ୍ ଅର୍ଥ ଆପଣଙ୍କ ଖାତାକୁ ₹1,500 ଆସିଛି।'
    }
  },
  {
    key: 'balance',
    aliases: ['account balance', 'available balance'],
    en: {
      meaning: 'The total money currently inside your bank account.',
      example: 'Check your balance before paying a large bill.'
    },
    hi: {
      meaning: 'अभी आपके बैंक खाते में मौजूद कुल पैसे।',
      example: 'बड़ा बिल भरने से पहले अपने खाते का बैलेंस देख लें।'
    },
    or: {
      meaning: 'ଏବେ ଆପଣଙ୍କ ବ୍ୟାଙ୍କ ଖାତାରେ ଥିବା ମୋଟ ଟଙ୍କା।',
      example: 'ବଡ଼ ବିଲ୍ ଦେବା ପୂର୍ବରୁ ଖାତାର ବାଲାନ୍ସ ଯାଞ୍ଚ କରନ୍ତୁ।'
    }
  },
  {
    key: 'transaction',
    aliases: ['transactions'],
    en: {
      meaning: 'Any time money is sent, received, paid, or taken out.',
      example: 'Save the transaction number after paying a bill.'
    },
    hi: {
      meaning: 'पैसे भेजने, पाने, निकालने या जमा करने का कोई भी लेन-देन।',
      example: 'बिल भरने के बाद लेन-देन नंबर संभाल कर रखें।'
    },
    or: {
      meaning: 'ଟଙ୍କା ପଠାଇବା, ପାଇବା ବା ଜମା କରିବାର ଯେକୌଣସି କାରବାର।',
      example: 'ବିଲ୍ ଦେବା ପରେ କାରବାର ନମ୍ବରଟି ସାଇତି ରଖନ୍ତୁ।'
    }
  },
  {
    key: 'emi',
    aliases: ['equated monthly installment', 'installment', 'instalment', 'installments'],
    en: {
      meaning: 'A fixed amount of money you pay back each month for a loan or item.',
      example: 'Check the monthly EMI before buying a phone on loan.'
    },
    hi: {
      meaning: 'कर्ज़ या किश्त पर लिए सामान के लिए हर महीने चुकाई जाने वाली तय रकम।',
      example: 'किश्त पर सामान लेने से पहले हर महीने की EMI देख लें।'
    },
    or: {
      meaning: 'ଋଣ ବା କିସ୍ତିରେ କିଣା ଜିନିଷ ପାଇଁ ପ୍ରତି ମାସରେ ଦେବାକୁ ଥିବା ନିର୍ଦ୍ଦିଷ୍ଟ ଟଙ୍କା।',
      example: 'କିସ୍ତିରେ କିଛି ନେବା ପୂର୍ବରୁ ମାସିକ EMI ଯାଞ୍ଚ କରନ୍ତୁ।'
    }
  },
  {
    key: 'interest',
    aliases: ['interest rate'],
    en: {
      meaning: 'Extra money added to savings you keep in a bank, or extra money charged on a loan.',
      example: 'A savings account earns interest, while a loan charges interest.'
    },
    hi: {
      meaning: 'बैंक में जमा पैसे पर मिलने वाला अतिरिक्त लाभ, या कर्ज़ पर लगने वाला अतिरिक्त शुल्क।',
      example: 'बचत खाते पर ब्याज मिलता है और कर्ज़ पर ब्याज देना पड़ता है।'
    },
    or: {
      meaning: 'ବ୍ୟାଙ୍କ ଜମା ଉପରେ ମିଳୁଥିବା ଅତିରିକ୍ତ ଟଙ୍କା, ବା ଋଣ ଉପରେ ଦେବାକୁ ଥିବା ଅତିରିକ୍ତ ଶୁଳ୍କ।',
      example: 'ସଞ୍ଚୟ ଖାତାରେ ସୁଧ ମିଳେ, କିନ୍ତୁ ଋଣରେ ସୁଧ ଦେବାକୁ ପଡ଼େ।'
    }
  },
  {
    key: 'penalty',
    aliases: ['penalties', 'fine', 'late fee', 'surcharge'],
    en: {
      meaning: 'Extra money you have to pay if a rule is broken or a bill is paid late.',
      example: 'Pay before the last date to avoid a late penalty.'
    },
    hi: {
      meaning: 'नियम टूटने या देर से बिल भरने पर लगने वाला अतिरिक्त जुर्माना।',
      example: 'जुर्माने से बचने के लिए आखिरी तारीख से पहले भुगतान करें।'
    },
    or: {
      meaning: 'ନିୟମ ଭାଙ୍ଗିଲେ ବା ବିଳମ୍ବରେ ବିଲ୍ ଦେଲେ ଦେବାକୁ ଥିବା ଅତିରିକ୍ତ ଜରିମାନା।',
      example: 'ଜରିମାନାରୁ ବଞ୍ଚିବା ପାଇଁ ଶେଷ ତାରିଖ ପୂର୍ବରୁ ପୈଠ କରନ୍ତୁ।'
    }
  },
  {
    key: 'refund',
    aliases: ['reimbursement', 'reimburse', 'refunded'],
    en: {
      meaning: 'Money given back to you when an order is cancelled or you paid too much.',
      example: 'You never need to type a UPI PIN to get a refund.'
    },
    hi: {
      meaning: 'ऑर्डर रद्द होने या ज़्यादा पैसे कटने पर आपका पैसा वापस मिलना।',
      example: 'रिफ़ंड पाने के लिए कभी भी UPI PIN नहीं डालना होता।'
    },
    or: {
      meaning: 'ଅର୍ଡର ବାତିଲ୍ ହେଲେ ବା ଅଧିକ ଟଙ୍କା କଟିଲେ ଆପଣଙ୍କ ଟଙ୍କା ଫେରସ୍ତ ଆସିବା।',
      example: 'ରିଫଣ୍ଡ ପାଇବା ପାଇଁ କେବେ UPI PIN ଦେବାକୁ ପଡ଼େ ନାହିଁ।'
    }
  },
  {
    key: 'autopay',
    aliases: ['auto-pay', 'standing instruction', 'e-mandate', 'mandate'],
    en: {
      meaning: 'Permission for a company to take money from your bank automatically each month.',
      example: 'Turn off autopay if you no longer use a service.'
    },
    hi: {
      meaning: 'हर महीने अपने आप बैंक खाते से पैसे कटने की अनुमति।',
      example: 'यदि कोई सेवा बंद करनी हो तो ऑटो-पे बंद कर दें।'
    },
    or: {
      meaning: 'ପ୍ରତି ମାସରେ ଆପେ ଆପେ ବ୍ୟାଙ୍କ ଖାତାରୁ ଟଙ୍କା କଟିବାର ଅନୁମତି।',
      example: 'ସେବା ବନ୍ଦ କରିବାକୁ ଚାହିଁଲେ ଅଟୋ-ପେ ବନ୍ଦ କରନ୍ତୁ।'
    }
  },
  {
    key: 'tds',
    aliases: ['tax deducted at source'],
    en: {
      meaning: 'Tax taken out automatically before your salary, prize, or bank interest is paid.',
      example: 'Banks may deduct TDS if your interest exceeds the limit.'
    },
    hi: {
      meaning: 'वेतन या ब्याज मिलने से पहले ही अपने आप काटा जाने वाला टैक्स।',
      example: 'ब्याज सीमा से ज़्यादा होने पर बैंक TDS काट सकता है।'
    },
    or: {
      meaning: 'ଦରମା ବା ସୁଧ ମିଳିବା ପୂର୍ବରୁ ଆପେ କଟାଯାଉଥିବା ଟିକସ।',
      example: 'ସୀମାଠାରୁ ଅଧିକ ସୁଧ ହେଲେ ବ୍ୟାଙ୍କ TDS କାଟିପାରେ।'
    }
  },
  {
    key: 'gst',
    aliases: ['goods and services tax'],
    en: {
      meaning: 'A government tax added to the price of most goods and services in India.',
      example: 'The bill shows the item price plus GST.'
    },
    hi: {
      meaning: 'भारत में सामान और सेवाओं की कीमत पर लगने वाला सरकारी टैक्स।',
      example: 'बिल में सामान के दाम के साथ GST अलग से लिखा होता है।'
    },
    or: {
      meaning: 'ଭାରତରେ ଜିନିଷ ଓ ସେବାର ଦାମ୍ ଉପରେ ଲାଗୁଥିବା ସରକାରୀ ଟିକସ।',
      example: 'ବିଲରେ ଜିନିଷ ଦାମ୍ ସହ GST ଅଲଗା ଲେଖାଥାଏ।'
    }
  },
  {
    key: 'phishing',
    aliases: ['scam', 'fraud', 'spoof', 'impersonation'],
    en: {
      meaning: 'A trick where someone pretends to be a bank or office to steal your PIN, OTP, or money.',
      example: 'Hang up and call 1930 if someone pressures you for an OTP.'
    },
    hi: {
      meaning: 'ऐसा धोखा जिसमें ठग बैंक या अधिकारी बनकर आपका PIN, OTP या पैसा चुराने की कोशिश करते हैं।',
      example: 'कोई OTP मांगे तो फ़ोन काटें और 1930 पर कॉल करें।'
    },
    or: {
      meaning: 'ଏକ ଠକେଇ ଯେଉଁଥିରେ କେହି ବ୍ୟାଙ୍କ ବା ଅଫିସର ସାଜି ଆପଣଙ୍କ PIN, OTP ବା ଟଙ୍କା ଚୋରି କରିବାକୁ ଚେଷ୍ଟା କରନ୍ତି।',
      example: 'କେହି OTP ମାଗିଲେ ଫୋନ୍ କାଟନ୍ତୁ ଏବଂ 1930କୁ କଲ୍ କରନ୍ତୁ।'
    }
  },
  {
    key: 'suspended',
    aliases: ['blocked', 'freeze', 'frozen', 'deactivated'],
    en: {
      meaning: 'Paused or stopped for a time. Scammers use fake "account blocked" alerts to scare you.',
      example: 'If a message threatens "account blocked in 24 hours", check directly with your bank.'
    },
    hi: {
      meaning: 'कुछ समय के लिए रोका या बंद किया गया। ठग अक्सर "खाता बंद होगा" कहकर डराते हैं।',
      example: 'ऐसा डराने वाला संदेश मिले तो सीधे बैंक शाखा से पता करें।'
    },
    or: {
      meaning: 'କିଛି ସମୟ ପାଇଁ ଅଟକାଇ ଦିଆଯିବା ବା ବନ୍ଦ କରାଯିବା। ଠକମାନେ "ଖାତା ବନ୍ଦ ହେବ" କହି ଡରାନ୍ତି।',
      example: 'ଏପରି ଧମକପୂର୍ଣ୍ଣ ମେସେଜ୍ ଆସିଲେ ସିଧାସଳଖ ବ୍ୟାଙ୍କ ସହ ଯୋଗାଯୋଗ କରନ୍ତୁ।'
    }
  },
  {
    key: 'urgent',
    aliases: ['immediately', 'expire', 'expires', 'expired', 'deadline'],
    en: {
      meaning: 'Saying you must act right now. Take a breath—real banks never force you to pay in seconds.',
      example: 'Stop and check before clicking any "urgent" link.'
    },
    hi: {
      meaning: 'तुरंत करने का दबाव डालना। शांत रहें—असली बैंक कभी जल्दबाज़ी में PIN नहीं मांगते।',
      example: 'किसी भी "तुरंत" वाले लिंक पर क्लिक करने से पहले रुक कर जांचें।'
    },
    or: {
      meaning: 'ତୁରନ୍ତ କରିବାକୁ ଚାପ ପକାଇବା। ଶାନ୍ତ ରୁହନ୍ତୁ—ପ୍ରକୃତ ବ୍ୟାଙ୍କ କେବେ ତରବରିଆ ଭାବେ PIN ମାଗେ ନାହିଁ।',
      example: 'କୌଣସି "ଜରୁରୀ" ଲିଙ୍କ୍ କ୍ଲିକ୍ କରିବା ପୂର୍ବରୁ ଅଟକି ଯାଞ୍ଚ କରନ୍ତୁ।'
    }
  },
  {
    key: 'confidential',
    aliases: ['privacy', 'private', 'sensitive'],
    en: {
      meaning: 'Information meant only for you, like passwords, OTPs, and bank PINs.',
      example: 'Keep confidential numbers out of public messages.'
    },
    hi: {
      meaning: 'सिर्फ़ आपके लिए निजी जानकारी, जैसे पासवर्ड, OTP और बैंक PIN।',
      example: 'निजी जानकारी कभी सार्वजनिक संदेशों में न लिखें।'
    },
    or: {
      meaning: 'କେବଳ ଆପଣଙ୍କ ପାଇଁ ବ୍ୟକ୍ତିଗତ ତଥ୍ୟ, ଯେପରି ପାସୱାର୍ଡ, OTP ଓ ବ୍ୟାଙ୍କ PIN।',
      example: 'ବ୍ୟକ୍ତିଗତ ନମ୍ବର କେବେ ସାର୍ବଜନୀନ ମେସେଜରେ ଲେଖନ୍ତୁ ନାହିଁ।'
    }
  },
  {
    key: 'terms',
    aliases: ['terms and conditions', 'conditions', 'agreement', 'contract', 'policy'],
    en: {
      meaning: 'The rules you agree to when you use a website, app, or bank service.',
      example: 'Check for hidden fees in the terms before saying yes.'
    },
    hi: {
      meaning: 'वे नियम जिन्हें आप किसी वेबसाइट, ऐप या सेवा का उपयोग करते समय मानते हैं।',
      example: 'हाँ करने से पहले नियमों में किसी शुल्क के बारे में देख लें।'
    },
    or: {
      meaning: 'କୌଣସି ୱେବସାଇଟ୍, ଆପ୍ ବା ସେବା ବ୍ୟବହାର କରିବା ବେଳେ ଆପଣ ମାନୁଥିବା ନିୟମ।',
      example: 'ହଁ କରିବା ପୂର୍ବରୁ ନିୟମରେ କୌଣସି ଶୁଳ୍କ ଅଛି କି ନାହିଁ ଦେଖନ୍ତୁ।'
    }
  },
  {
    key: 'guardian',
    aliases: ['caregiver', 'trusted person', 'legal guardian'],
    en: {
      meaning: 'A family member or trusted helper who looks after or supports someone.',
      example: 'You can ask your guardian to check a form with you.'
    },
    hi: {
      meaning: 'परिवार का सदस्य या भरोसेमंद सहायक जो देखभाल और मदद करता है।',
      example: 'आप अपने अभिभावक से फ़ॉर्म जांचने में मदद ले सकते हैं।'
    },
    or: {
      meaning: 'ପରିବାରର ସଦସ୍ୟ ବା ବିଶ୍ୱସ୍ତ ସହାୟକ ଯିଏ ଯତ୍ନ ନିଅନ୍ତି ଓ ସାହାଯ୍ୟ କରନ୍ତି।',
      example: 'ଆପଣ ଫର୍ମ ଯାଞ୍ଚ କରିବାକୁ ଆପଣଙ୍କ ଅଭିଭାବକଙ୍କ ସାହାଯ୍ୟ ନେଇପାରିବେ।'
    }
  },
  {
    key: 'portal',
    aliases: ['website', 'seva kendra', 'kendra'],
    en: {
      meaning: 'An official website or help center where you apply for government services.',
      example: 'You can submit the form on the portal or at your local Seva Kendra.'
    },
    hi: {
      meaning: 'सरकारी सेवाओं के लिए बनी आधिकारिक वेबसाइट या मदद केंद्र।',
      example: 'आप सरकारी पोर्टल या नज़दीकी सेवा केंद्र पर फ़ॉर्म जमा कर सकते हैं।'
    },
    or: {
      meaning: 'ସରକାରୀ ସେବା ପାଇଁ ଥିବା ଆନୁଷ୍ଠାନିକ ୱେବସାଇଟ୍ ବା ସାହାଯ୍ୟ କେନ୍ଦ୍ର।',
      example: 'ଆପଣ ପୋର୍ଟାଲରେ ବା ନିକଟସ୍ଥ ସେବା କେନ୍ଦ୍ରରେ ଫର୍ମ ଜମା କରିପାରିବେ।'
    }
  },
  {
    key: 'acknowledgment',
    aliases: ['acknowledgement', 'receipt', 'reference number', 'tracking number'],
    en: {
      meaning: 'A proof slip or number showing the office received your form or payment.',
      example: 'Write down your acknowledgment number so you can check progress later.'
    },
    hi: {
      meaning: 'एक रसीद या नंबर जो साबित करता है कि आपका फ़ॉर्म या पैसा जमा हो गया है।',
      example: 'बाद में स्थिति देखने के लिए रसीद नंबर लिख कर रख लें।'
    },
    or: {
      meaning: 'ଏକ ରସିଦ ବା ନମ୍ବର ଯାହା ଦେଖାଏ ଯେ ଆପଣଙ୍କ ଫର୍ମ ବା ଟଙ୍କା ଗ୍ରହଣ ହୋଇଛି।',
      example: 'ପରେ ସ୍ଥିତି ଦେଖିବା ପାଇଁ ରସିଦ ନମ୍ବର ଟିପି ରଖନ୍ତୁ।'
    }
  },
  {
    key: 'collateral',
    aliases: ['security deposit', 'guarantor', 'surety'],
    en: {
      meaning: 'Something valuable (like gold or land) promised to a bank if a loan cannot be paid back.',
      example: 'Ask clearly whether a loan needs collateral.'
    },
    hi: {
      meaning: 'कर्ज़ न चुका पाने की स्थिति में बैंक के पास गारंटी के तौर पर रखी जाने वाली संपत्ति।',
      example: 'कर्ज़ लेने से पहले पूछें कि क्या किसी गारंटी की ज़रूरत है।'
    },
    or: {
      meaning: 'ଋଣ ଶୁଝି ନ ପାରିଲେ ବ୍ୟାଙ୍କ ପାଖରେ ବନ୍ଧକ ବା ଗ୍ୟାରେଣ୍ଟି ଭାବେ ରଖାଯାଉଥିବା ସମ୍ପତ୍ତି।',
      example: 'ଋଣ ନେବା ପୂର୍ବରୁ କୌଣସି ବନ୍ଧକ ଦରକାର କି ନାହିଁ ପଚାରନ୍ତୁ।'
    }
  },
  {
    key: 'claim',
    aliases: ['insurance claim', 'compensation'],
    en: {
      meaning: 'Asking an insurance company or office to pay for damage, medical care, or loss.',
      example: 'Keep hospital bills safe so you can file a claim.'
    },
    hi: {
      meaning: 'बीमा कंपनी या विभाग से इलाज या नुकसान की भरपाई के पैसे मांगना।',
      example: 'क्लेम करने के लिए अस्पताल के बिल संभाल कर रखें।'
    },
    or: {
      meaning: 'ବୀମା କମ୍ପାନୀ ବା ଅଫିସରୁ ଚିକିତ୍ସା ବା କ୍ଷତିପୂରଣ ଟଙ୍କା ମାଗିବା।',
      example: 'କ୍ଲେମ୍ କରିବା ପାଇଁ ଡାକ୍ତରଖାନା ବିଲ୍ ସାଇତି ରଖନ୍ତୁ।'
    }
  },
  {
    key: 'premium',
    aliases: ['insurance premium'],
    en: {
      meaning: 'The regular fee you pay to keep an insurance policy active.',
      example: 'Pay the yearly premium on time so your health cover stays active.'
    },
    hi: {
      meaning: 'बीमा पॉलिसी चालू रखने के लिए समय-समय पर दिया जाने वाला शुल्क।',
      example: 'स्वास्थ्य बीमा चालू रखने के लिए प्रीमियम समय पर भरें।'
    },
    or: {
      meaning: 'ବୀମା ପଲିସି ଚାଲୁ ରଖିବା ପାଇଁ ନିୟମିତ ଦେବାକୁ ଥିବା ଶୁଳ୍କ।',
      example: 'ସ୍ୱାସ୍ଥ୍ୟ ବୀମା ଚାଲୁ ରଖିବାକୁ ସମୟରେ ପ୍ରିମିୟମ୍ ଦିଅନ୍ତୁ।'
    }
  },
  {
    key: 'deductible',
    aliases: ['deduction', 'deduct', 'deducted', 'exemption', 'rebate'],
    en: {
      meaning: 'An amount subtracted from a total, or the part of a bill you pay first before insurance pays.',
      example: 'Check how much tax deduction applies before you pay.'
    },
    hi: {
      meaning: 'कुल रकम में से घटाई या कम की जाने वाली राशि।',
      example: 'भुगतान से पहले देख लें कि कितनी छूट या कटौती मिल रही है।'
    },
    or: {
      meaning: 'ମୋଟ ପରିମାଣରୁ କଟାଯାଉଥିବା ବା ଛାଡ଼ ହେଉଥିବା ଟଙ୍କା।',
      example: 'ଟଙ୍କା ଦେବା ପୂର୍ବରୁ କେତେ ଛାଡ଼ ମିଳୁଛି ଦେଖନ୍ତୁ।'
    }
  },
  {
    key: 'overdraft',
    aliases: ['overdrawn'],
    en: {
      meaning: 'Taking out more money than you have in your bank account, which usually costs extra fees.',
      example: 'An overdraft fee is charged if your account goes below zero.'
    },
    hi: {
      meaning: 'खाते में मौजूद पैसों से ज़्यादा पैसे निकाल लेना, जिस पर शुल्क लग सकता है।',
      example: 'खाता शून्य से नीचे जाने पर ओवरड्राफ्ट शुल्क लग सकता है।'
    },
    or: {
      meaning: 'ଖାତାରେ ଥିବା ଟଙ୍କାରୁ ଅଧିକ ଟଙ୍କା ଉଠାଇବା, ଯାହା ଉପରେ ଅତିରିକ୍ତ ଶୁଳ୍କ ଲାଗିପାରେ।',
      example: 'ଖାତା ଶୂନ୍ୟରୁ ତଳକୁ ଗଲେ ଓଭରଡ୍ରାଫ୍ଟ ଶୁଳ୍କ ଲାଗିପାରେ।'
    }
  },
  {
    key: 'remittance',
    aliases: ['remit', 'neft', 'rtgs', 'imps'],
    en: {
      meaning: 'Sending money from one bank account or place to another.',
      example: 'NEFT and IMPS are ways to send money between banks.'
    },
    hi: {
      meaning: 'एक बैंक खाते या जगह से दूसरे खाते में पैसा भेजना।',
      example: 'NEFT और IMPS बैंकों के बीच पैसे भेजने के तरीके हैं।'
    },
    or: {
      meaning: 'ଗୋଟିଏ ବ୍ୟାଙ୍କ ଖାତାରୁ ଅନ୍ୟ ଖାତାକୁ ଟଙ୍କା ପଠାଇବା।',
      example: 'NEFT ଏବଂ IMPS ବ୍ୟାଙ୍କ ମଧ୍ୟରେ ଟଙ୍କା ପଠାଇବାର ଉପାୟ।'
    }
  },
  {
    key: 'cheque',
    aliases: ['check', 'demand draft', 'cancelled cheque', 'canceled cheque'],
    en: {
      meaning: 'A printed bank paper you sign to pay someone an exact amount of money.',
      example: 'Write "CANCELLED" across a blank cheque only when a bank asks for account proof.'
    },
    hi: {
      meaning: 'बैंक का छपा हुआ कागज़ जिस पर हस्ताक्षर करके किसी को तय पैसे दिए जाते हैं।',
      example: 'खाते के सबूत के लिए ही चेक पर "CANCELLED" लिखकर दें।'
    },
    or: {
      meaning: 'ବ୍ୟାଙ୍କର ଛପା କାଗଜ ଯେଉଁଥିରେ ଦସ୍ତଖତ କରି କାହାକୁ ନିର୍ଦ୍ଦିଷ୍ଟ ଟଙ୍କା ଦିଆଯାଏ।',
      example: 'ଖାତା ପ୍ରମାଣ ପାଇଁ ବ୍ୟାଙ୍କ ମାଗିଲେ ହିଁ ଚେକରେ "CANCELLED" ଲେଖି ଦିଅନ୍ତୁ।'
    }
  },
  {
    key: 'arrears',
    aliases: ['overdue', 'outstanding'],
    en: {
      meaning: 'Unpaid money from earlier months that is still owed or waiting to be paid.',
      example: 'Pension arrears are past monthly amounts paid together.'
    },
    hi: {
      meaning: 'पिछले महीनों का बकाया पैसा जो अभी मिलना या चुकाना बाकी है।',
      example: 'पेंशन का बकाया पैसा एक साथ खाते में आता है।'
    },
    or: {
      meaning: 'ଆଗ ମାସଗୁଡ଼ିକର ବାକି ଥିବା ଟଙ୍କା ଯାହା ଏବେ ବି ଦେବାକୁ ବା ପାଇବାକୁ ଅଛି।',
      example: 'ପେନସନର ବାକି ଟଙ୍କା ଏକାଠି ମିଳିଥାଏ।'
    }
  },
  {
    key: 'moratorium',
    aliases: ['grace period'],
    en: {
      meaning: 'A temporary pause when you are allowed extra time before paying a loan or bill.',
      example: 'A moratorium gives extra months before repayments start.'
    },
    hi: {
      meaning: 'किश्त या बिल चुकाने के लिए कुछ समय की अस्थायी छूट या मोहलत।',
      example: 'मोरेटोरियम में कर्ज़ चुकाने के लिए थोड़ा अतिरिक्त समय मिलता है।'
    },
    or: {
      meaning: 'ଋଣ ବା ବିଲ୍ ଶୁଝିବା ପାଇଁ କିଛି ସମୟର ସାମୟିକ ଛାଡ଼ ବା ବିରତି।',
      example: 'ମୋରାଟୋରିୟମରେ ଋଣ ଦେବା ପାଇଁ ଅତିରିକ୍ତ ସମୟ ମିଳେ।'
    }
  },
  {
    key: 'lien',
    aliases: ['hold amount'],
    en: {
      meaning: 'A legal lock on some money in your account until a payment or check is settled.',
      example: 'A lien amount cannot be withdrawn until the bank clears it.'
    },
    hi: {
      meaning: 'खाते के कुछ पैसों पर बैंक द्वारा लगाई गई अस्थायी रोक।',
      example: 'लियन लगी हुई रकम तब तक नहीं निकाली जा सकती जब तक बैंक रोक न हटाए।'
    },
    or: {
      meaning: 'କୌଣସି କାରବାର ସରିବା ଯାଏଁ ଖାତାର କିଛି ଟଙ୍କା ଉପରେ ବ୍ୟାଙ୍କ ରଖିଥିବା ଅଟକ।',
      example: 'ବ୍ୟାଙ୍କ ଅଟକ ହଟାଇବା ଯାଏଁ ଲିଏନ୍ ଟଙ୍କା ଉଠାଇ ହେବ ନାହିଁ।'
    }
  },
  {
    key: 'qr',
    aliases: ['qr code', 'scan qr'],
    en: {
      meaning:
        'A square black-and-white pattern your phone camera scans to pay or open a link. You never scan a QR code to receive money.',
      example: 'Scan the shop QR code only when paying a bill.'
    },
    hi: {
      meaning:
        'चौकोर काला-सफ़ेद कोड जिसे फ़ोन से स्कैन करके भुगतान करते हैं। पैसे पाने के लिए कभी QR कोड स्कैन नहीं करते।',
      example: 'दुकान पर पैसे देते समय ही QR कोड स्कैन करें।'
    },
    or: {
      meaning:
        'ଚାରିଚକିଆ କଳା-ଧଳା ଚିତ୍ର ଯାହାକୁ ଫୋନରେ ସ୍କାନ୍ କରି ଟଙ୍କା ଦିଆଯାଏ। ଟଙ୍କା ପାଇବାକୁ କେବେ QR ସ୍କାନ୍ କରନ୍ତୁ ନାହିଁ।',
      example: 'ଦୋକାନରେ ଟଙ୍କା ଦେବା ବେଳେ ହିଁ QR କୋଡ୍ ସ୍କାନ୍ କରନ୍ତୁ।'
    }
  },
  {
    key: 'diagnosis',
    aliases: ['symptom', 'symptoms', 'prescription', 'dosage'],
    en: {
      meaning: 'What a doctor finds is causing an illness, or instructions for taking medicine.',
      example: 'Ask your doctor to write medicine timings clearly.'
    },
    hi: {
      meaning: 'डॉक्टर द्वारा बीमारी की पहचान करना या दवा लेने का सही तरीका।',
      example: 'डॉक्टर से दवा खाने का समय साफ़ लिखने को कहें।'
    },
    or: {
      meaning: 'ଡାକ୍ତରଙ୍କ ଦ୍ୱାରା ରୋଗ ଚିହ୍ନଟ କରିବା ବା ଔଷଧ ଖାଇବାର ନିୟମ।',
      example: 'ଡାକ୍ତରଙ୍କୁ ଔଷଧ ଖାଇବା ସମୟ ସ୍ପଷ୍ଟ ଲେଖିବାକୁ କୁହନ୍ତୁ।'
    }
  },
  {
    key: 'notification',
    aliases: ['circular', 'ordinance', 'gazette', 'statutory'],
    en: {
      meaning: 'An official public announcement or rule shared by a government office.',
      example: 'Read the date at the top of the government circular.'
    },
    hi: {
      meaning: 'सरकार या किसी कार्यालय द्वारा जारी किया गया आधिकारिक नियम या सूचना।',
      example: 'सरकारी सूचना के ऊपर लिखी तारीख ज़रूर पढ़ें।'
    },
    or: {
      meaning: 'ସରକାର ବା କାର୍ଯ୍ୟାଳୟ ଦ୍ୱାରା ଜାରି କରାଯାଇଥିବା ଆନୁଷ୍ଠାନିକ ସୂଚନା ବା ନିୟମ।',
      example: 'ସରକାରୀ ସୂଚନାର ଉପରେ ଥିବା ତାରିଖ ନିଶ୍ଚୟ ପଢ଼ନ୍ତୁ।'
    }
  },
  {
    key: 'jurisdiction',
    aliases: ['tribunal', 'appeal', 'petition'],
    en: {
      meaning: 'The area or court that has the legal power to handle a case or request.',
      example: 'Check which local office has jurisdiction for your district.'
    },
    hi: {
      meaning: 'वह क्षेत्र या अदालत जिसे किसी मामले की सुनवाई करने का अधिकार है।',
      example: 'जांचें कि आपके ज़िले का मामला किस कार्यालय के अधिकार क्षेत्र में आता है।'
    },
    or: {
      meaning: 'ଯେଉଁ ଅଞ୍ଚଳ ବା ଅଦାଲତର କୌଣସି ମାମଲା ଶୁଣିବାର ଆଇନଗତ ଅଧିକାର ଅଛି।',
      example: 'ଆପଣଙ୍କ ଜିଲ୍ଲା ପାଇଁ କେଉଁ କାର୍ଯ୍ୟାଳୟର ଅଧିକାର ଅଛି ଦେଖନ୍ତୁ।'
    }
  },
  {
    key: 'indemnity',
    aliases: ['liability', 'liable'],
    en: {
      meaning: 'Responsibility to pay for loss or damage if something goes wrong.',
      example: 'Read carefully before signing any paper about liability.'
    },
    hi: {
      meaning: 'कोई नुकसान होने पर उसकी भरपाई करने की कानूनी ज़िम्मेदारी।',
      example: 'ज़िम्मेदारी वाले किसी भी कागज़ पर हस्ताक्षर करने से पहले ध्यान से पढ़ें।'
    },
    or: {
      meaning: 'କୌଣସି କ୍ଷତି ହେଲେ ତାହାର ଭରଣା କରିବାର ଆଇନଗତ ଦାୟିତ୍ୱ।',
      example: 'ଦାୟିତ୍ୱ ସମ୍ବନ୍ଧୀୟ କୌଣସି କାଗଜରେ ଦସ୍ତଖତ କରିବା ପୂର୍ବରୁ ଭଲରେ ପଢ଼ନ୍ତୁ।'
    }
  },
  {
    key: 'renewal',
    aliases: ['renew', 'renewed'],
    en: {
      meaning: 'Extending a card, certificate, or plan so it keeps working after the end date.',
      example: 'Submit your renewal before the card expires.'
    },
    hi: {
      meaning: 'किसी कार्ड, प्रमाणपत्र या योजना की समय-सीमा को आगे बढ़ाना।',
      example: 'कार्ड की तारीख खत्म होने से पहले नवीनीकरण कराएं।'
    },
    or: {
      meaning: 'କୌଣସି କାର୍ଡ, ପ୍ରମାଣପତ୍ର ବା ଯୋଜନାର ଅବଧି ବଢ଼ାଇବା।',
      example: 'କାର୍ଡ ସମୟ ସରିବା ପୂର୍ବରୁ ନବୀକରଣ କରାନ୍ତୁ।'
    }
  },
  {
    key: 'ration',
    aliases: ['ration card', 'pds'],
    en: {
      meaning: 'An official family card used to buy food grains and essentials at low government prices.',
      example: 'Carry your ration card to the fair-price shop.'
    },
    hi: {
      meaning: 'सरकारी सस्ते गल्ले की दुकान से अनाज पाने के लिए परिवार का आधिकारिक कार्ड।',
      example: 'अनाज लेने के लिए अपना राशन कार्ड साथ ले जाएं।'
    },
    or: {
      meaning: 'ସରକାରୀ ସୁଲଭ ଦୋକାନରୁ କମ୍ ଦାମରେ ଖାଦ୍ୟ ଶସ୍ୟ ପାଇବା ପାଇଁ ପରିବାର କାର୍ଡ।',
      example: 'ଚାଉଳ ବା ରାସନ ନେବାକୁ ରାସନ କାର୍ଡ ସାଙ୍ଗରେ ନିଅନ୍ତୁ।'
    }
  },
  {
    key: 'income',
    aliases: ['annual income', 'monthly income'],
    en: {
      meaning: 'The money a person or family earns from work, pension, or business.',
      example: 'An income certificate shows how much your family earns in a year.'
    },
    hi: {
      meaning: 'काम, पेंशन या व्यापार से एक व्यक्ति या परिवार की होने वाली कमाई।',
      example: 'आय प्रमाणपत्र बताता है कि आपके परिवार की सालाना कमाई कितनी है।'
    },
    or: {
      meaning: 'କାମ, ପେନସନ ବା ବ୍ୟବସାୟରୁ ଜଣେ ବ୍ୟକ୍ତି ବା ପରିବାରର ରୋଜଗାର।',
      example: 'ଆୟ ପ୍ରମାଣପତ୍ର ଆପଣଙ୍କ ପରିବାରର ବାର୍ଷିକ ଆୟ ଦେଖାଏ।'
    }
  },
  {
    key: 'provident fund',
    aliases: ['pf', 'epf', 'epfo', 'ppf', 'gratuity', 'corpus'],
    en: {
      meaning: 'Long-term savings built up during your working years for retirement.',
      example: 'Keep your UAN and bank details updated for your provident fund.'
    },
    hi: {
      meaning: 'नौकरी के दौरान बुढ़ापे के लिए जोड़ी जाने वाली लंबी अवधि की बचत।',
      example: 'PF निकालने के लिए अपना UAN और बैंक खाता अपडेट रखें।'
    },
    or: {
      meaning: 'ଚାକିରି ସମୟରେ ଭବିଷ୍ୟତ ଓ ଅବସର ପାଇଁ ଜମା ହେଉଥିବା ଦୀର୍ଘକାଳୀନ ସଞ୍ଚୟ।',
      example: 'PF ପାଇଁ ଆପଣଙ୍କ UAN ଓ ବ୍ୟାଙ୍କ ତଥ୍ୟ ଅପଡେଟ୍ ରଖନ୍ତୁ।'
    }
  },
  {
    key: 'dividend',
    aliases: ['annuity', 'maturity', 'tenure'],
    en: {
      meaning: 'Money paid out from savings or investments, or the total time a plan lasts.',
      example: 'Check the tenure so you know when your fixed deposit matures.'
    },
    hi: {
      meaning: 'बचत या निवेश से मिलने वाला हिस्सा, या किसी योजना के चलने की कुल अवधि।',
      example: 'FD जमा करते समय उसकी अवधि (tenure) ज़रूर देखें।'
    },
    or: {
      meaning: 'ସଞ୍ଚୟ ବା ନିବେଶରୁ ମିଳୁଥିବା ଅଂଶ, କିମ୍ବା କୌଣସି ଯୋଜନାର ମୋଟ ସମୟସୀମା।',
      example: 'FD ରଖିବା ବେଳେ ତାହାର ସମୟସୀମା (tenure) ନିଶ୍ଚୟ ଦେଖନ୍ତୁ।'
    }
  },
  {
    key: 'accessible',
    aliases: ['accessibility', 'accommodation', 'assistive'],
    en: {
      meaning: 'Easy to use, read, and understand for everyone, including people with disabilities.',
      example: 'Larger text and clear buttons make a form accessible.'
    },
    hi: {
      meaning: 'हर किसी के लिए, जिसमें दिव्यांगजन भी शामिल हैं, उपयोग करने और समझने में आसान।',
      example: 'बड़े अक्षर और साफ़ बटन किसी फ़ॉर्म को सुगम बनाते हैं।'
    },
    or: {
      meaning: 'ଭିନ୍ନକ୍ଷମ ବ୍ୟକ୍ତିଙ୍କ ସମେତ ସମସ୍ତଙ୍କ ପାଇଁ ପଢ଼ିବା ଓ ବ୍ୟବହାର କରିବା ସହଜ।',
      example: 'ବଡ଼ ଅକ୍ଷର ଓ ସ୍ପଷ୍ଟ ବଟନ୍ ଫର୍ମକୁ ସୁଗମ କରେ।'
    }
  },
  {
    key: 'bank',
    aliases: ['banks', 'banking', 'बैंक', 'ବ୍ୟାଙ୍କ'],
    en: {
      meaning: 'A safe place that keeps your money and lets you pay bills or send money.',
      example: 'Keep your bank passbook and PIN in a safe place.'
    },
    hi: {
      meaning: 'वह सुरक्षित संस्था जहाँ आपका पैसा जमा रहता है और आप बिल भर या पैसे भेज सकते हैं।',
      example: 'अपनी बैंक पासबुक और PIN सुरक्षित रखें।'
    },
    or: {
      meaning: 'ଏକ ସୁରକ୍ଷିତ ସ୍ଥାନ ଯେଉଁଠି ଆପଣଙ୍କ ଟଙ୍କା ରହେ ଏବଂ ଆପଣ ବିଲ୍ ଦେଇପାରନ୍ତି।',
      example: 'ଆପଣଙ୍କ ବ୍ୟାଙ୍କ ପାସବୁକ୍ ଓ PIN ସୁରକ୍ଷିତ ରଖନ୍ତୁ।'
    }
  },
  {
    key: 'account',
    aliases: ['accounts', 'bank account', 'खाता', 'ଖାତା'],
    en: {
      meaning: 'Your personal record at a bank or website that holds your money or details.',
      example: 'Check your bank account number before sending money.'
    },
    hi: {
      meaning: 'बैंक या वेबसाइट पर आपका व्यक्तिगत खाता जिसमें आपका पैसा या जानकारी रहती है।',
      example: 'पैसे भेजने से पहले अपना बैंक खाता नंबर जांच लें।'
    },
    or: {
      meaning: 'ବ୍ୟାଙ୍କ ବା ୱେବସାଇଟରେ ଥିବା ଆପଣଙ୍କ ବ୍ୟକ୍ତିଗତ ଖାତା ଯେଉଁଥିରେ ଟଙ୍କା ବା ତଥ୍ୟ ରହେ।',
      example: 'ଟଙ୍କା ପଠାଇବା ପୂର୍ବରୁ ଆପଣଙ୍କ ବ୍ୟାଙ୍କ ଖାତା ନମ୍ବର ଯାଞ୍ଚ କରନ୍ତୁ।'
    }
  },
  {
    key: 'document',
    aliases: ['documents', 'दस्तावेज़', 'କାଗଜପତ୍ର'],
    en: {
      meaning: 'An important paper or computer file with facts, like an ID card or form.',
      example: 'Keep your Aadhaar and bank documents ready before starting.'
    },
    hi: {
      meaning: 'पहचान पत्र या फ़ॉर्म जैसा कोई ज़रूरी कागज़ या कंप्यूटर फ़ाइल।',
      example: 'शुरू करने से पहले अपने ज़रूरी दस्तावेज़ तैयार रखें।'
    },
    or: {
      meaning: 'ପରିଚୟ ପତ୍ର ବା ଫର୍ମ ପରି କୌଣସି ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ କାଗଜ ବା ଫାଇଲ୍।',
      example: 'ଆରମ୍ଭ କରିବା ପୂର୍ବରୁ ଆପଣଙ୍କ କାଗଜପତ୍ର ପ୍ରସ୍ତୁତ ରଖନ୍ତୁ।'
    }
  },
  {
    key: 'submit',
    aliases: ['submitted', 'submitting', 'submission', 'जमा करें', 'ଦାଖଲ'],
    en: {
      meaning: 'To send in a finished form or document so the office can check it.',
      example: 'Check all your answers before you tap submit.'
    },
    hi: {
      meaning: 'भरा हुआ फ़ॉर्म या कागज़ जांच के लिए कार्यालय को भेजना।',
      example: 'जमा करने से पहले अपने सभी उत्तर जांच लें।'
    },
    or: {
      meaning: 'ପୂରଣ ହୋଇଥିବା ଫର୍ମ ବା କାଗଜ ଯାଞ୍ଚ ପାଇଁ ଅଫିସକୁ ପଠାଇବା।',
      example: 'ଦାଖଲ କରିବା ପୂର୍ବରୁ ଆପଣଙ୍କ ସବୁ ଉତ୍ତର ଯାଞ୍ଚ କରନ୍ତୁ।'
    }
  },
  {
    key: 'download',
    aliases: ['downloaded', 'downloading', 'डाउनलोड'],
    en: {
      meaning: 'To copy a file or form from the internet onto your phone or computer.',
      example: 'You can download your receipt after paying.'
    },
    hi: {
      meaning: 'इंटरनेट से कोई फ़ाइल या फ़ॉर्म अपने फ़ोन या कंप्यूटर में सेव करना।',
      example: 'भुगतान के बाद आप अपनी रसीद डाउनलोड कर सकते हैं।'
    },
    or: {
      meaning: 'ଇଣ୍ଟରନେଟରୁ କୌଣସି ଫାଇଲ୍ ବା ଫର୍ମ ନିଜ ଫୋନ୍ ବା କମ୍ପ୍ୟୁଟରରେ ସେଭ୍ କରିବା।',
      example: 'ଟଙ୍କା ଦେବା ପରେ ଆପଣ ନିଜ ରସିଦ ଡାଉନଲୋଡ୍ କରିପାରିବେ।'
    }
  }
];

const SUGAM_GLOSSARY_INDEX = new Map();
for (const entry of SUGAM_WORD_GLOSSARY) {
  SUGAM_GLOSSARY_INDEX.set(entry.key, entry);
  if (Array.isArray(entry.aliases)) {
    for (const alias of entry.aliases) {
      SUGAM_GLOSSARY_INDEX.set(alias.toLowerCase(), entry);
    }
  }
}

const SUGAM_INDIAN_NUMBER_UNITS = {
  en: { crore: 'crore', lakh: 'lakh', thousand: 'thousand', rupees: 'rupees' },
  hi: { crore: 'करोड़', lakh: 'लाख', thousand: 'हज़ार', rupees: 'रुपये' },
  or: { crore: 'କୋଟି', lakh: 'ଲକ୍ଷ', thousand: 'ହଜାର', rupees: 'ଟଙ୍କା' }
};

function sugamNormalizeSelection(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/^[\s"'“”‘’()[\]{}.,!?;:।—–-]+|[\s"'“”‘’()[\]{}.,!?;:।—–-]+$/g, '')
    .replace(/\s+/g, ' ');
}

function sugamCandidateStems(normalizedLower) {
  const candidates = new Set([normalizedLower]);
  const noPossessive = normalizedLower.replace(/['’]s$/, '');
  candidates.add(noPossessive);

  // Common UK/US spelling variants
  const variant = noPossessive
    .replace(/ise$/g, 'ize')
    .replace(/ised$/g, 'ized')
    .replace(/isation$/g, 'ization')
    .replace(/our$/g, 'or')
    .replace(/re$/g, 'er')
    .replace(/instalment/g, 'installment');
  candidates.add(variant);

  // Hyphen / space equivalence
  for (const item of Array.from(candidates)) {
    candidates.add(item.replace(/-/g, ' '));
    candidates.add(item.replace(/\s+/g, '-'));
  }

  // Basic inflection stripping for single words
  for (const word of Array.from(candidates)) {
    if (word.includes(' ')) continue;
    if (word.endsWith('ies') && word.length > 4) candidates.add(word.slice(0, -3) + 'y');
    if (word.endsWith('ied') && word.length > 4) candidates.add(word.slice(0, -3) + 'y');
    if (word.endsWith('es') && word.length > 3) {
      candidates.add(word.slice(0, -2));
      candidates.add(word.slice(0, -1));
    }
    if (word.endsWith('s') && word.length > 3) candidates.add(word.slice(0, -1));
    if (word.endsWith('ed') && word.length > 4) {
      candidates.add(word.slice(0, -2));
      candidates.add(word.slice(0, -1));
    }
    if (word.endsWith('ing') && word.length > 5) {
      candidates.add(word.slice(0, -3));
      candidates.add(word.slice(0, -3) + 'e');
    }
    if (word.endsWith('ly') && word.length > 4) candidates.add(word.slice(0, -2));
  }

  return Array.from(candidates);
}

function sugamFormatIndianAmount(num, lang) {
  const vocab = SUGAM_INDIAN_NUMBER_UNITS[lang] || SUGAM_INDIAN_NUMBER_UNITS.en;
  let value = Math.round(num);
  if (value === 0) return `0 ${vocab.rupees}`;
  const parts = [];
  const crore = Math.floor(value / 10000000);
  value %= 10000000;
  const lakh = Math.floor(value / 100000);
  value %= 100000;
  const thousand = Math.floor(value / 1000);
  value %= 1000;
  if (crore > 0) parts.push(`${crore} ${vocab.crore}`);
  if (lakh > 0) parts.push(`${lakh} ${vocab.lakh}`);
  if (thousand > 0) parts.push(`${thousand} ${vocab.thousand}`);
  if (value > 0) parts.push(String(value));
  return `${parts.join(' ')} ${vocab.rupees}`;
}

const SugamWordGlossary = {
  /**
   * Normalizes and validates whether a selection is suitable for word/phrase explanation.
   * Returns cleaned text or '' if invalid (empty, single character, or whole paragraph).
   */
  extractExplainableText(rawText) {
    const cleaned = sugamNormalizeSelection(rawText);
    if (!cleaned || cleaned.length < 2 || cleaned.length > 60) return '';
    const words = cleaned.split(/\s+/);
    if (words.length > 6) return '';
    // Ignore selections with no letters or digits (pure punctuation)
    if (!/[\p{L}\p{N}]/u.test(cleaned)) return '';
    return cleaned;
  },

  /**
   * Looks up a plain-language meaning on-device in `lang` ('en', 'hi', or 'or').
   * Returns { word, matchedTerm, meaning, example, source: 'local' } or null.
   */
  lookup(rawText, lang = 'en') {
    const cleaned = this.extractExplainableText(rawText);
    if (!cleaned) return null;

    const targetLang = lang === 'hi' || lang === 'or' ? lang : 'en';
    const lower = cleaned.toLowerCase();

    // 1. Direct & stemmed lookup
    for (const candidate of sugamCandidateStems(lower)) {
      const entry = SUGAM_GLOSSARY_INDEX.get(candidate);
      if (entry) {
        const copy = entry[targetLang] || entry.en;
        return {
          word: cleaned,
          matchedTerm: entry.key,
          meaning: copy.meaning,
          example: copy.example || '',
          source: 'local'
        };
      }
    }

    // 2. Currency or large Indian number lookup (e.g. ₹1,50,000 or Rs. 2500)
    const currencyMatch = cleaned.match(/^(?:₹|Rs\.?|INR)?\s*([0-9]+(?:,[0-9]+)*(?:\.[0-9]{1,2})?)$/i);
    if (currencyMatch) {
      const hasCurrency = /^(?:₹|Rs\.?|INR)/i.test(cleaned);
      const numeric = parseFloat(currencyMatch[1].replace(/,/g, ''));
      if (!Number.isNaN(numeric) && numeric >= 1 && (hasCurrency || numeric >= 1000)) {
        const spoken = sugamFormatIndianAmount(numeric, targetLang);
        const meaning =
          typeof SugamI18n !== 'undefined'
            ? SugamI18n.get('ewNumberExplanation', { words: spoken })
            : `In Indian words, this amount is ${spoken}.`;
        return {
          word: cleaned,
          matchedTerm: cleaned,
          meaning,
          example: '',
          source: 'local'
        };
      }
    }

    // 3. Multi-word phrase fallback: match a known key term inside a short phrase
    const words = lower.split(/\s+/);
    if (words.length > 1) {
      for (const word of words) {
        const sub = sugamNormalizeSelection(word);
        if (sub.length < 2) continue;
        for (const candidate of sugamCandidateStems(sub)) {
          const entry = SUGAM_GLOSSARY_INDEX.get(candidate);
          if (entry) {
            const copy = entry[targetLang] || entry.en;
            return {
              word: cleaned,
              matchedTerm: entry.key,
              meaning: copy.meaning,
              example: copy.example || '',
              source: 'local'
            };
          }
        }
      }
    }

    return null;
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SUGAM_WORD_GLOSSARY, SUGAM_GLOSSARY_INDEX, SugamWordGlossary };
}
