window.SUGAM_DATA = {
  "appTitle": "SUGAM",
  "appSubtitle": "SafePay Trainer",
  "tracks": [
    {
      "id": "track-1",
      "title": "Safe UPI Payments",
      "description": "Build calm muscle memory for everyday payments and learn what to do when payments are pending or fail.",
      "lessons": [
        {
          "id": "1.1",
          "title": "The 4-Step Payment Routine",
          "goldenRule": "Always follow the same order: Scan, check the name and amount, pause for 3 seconds, then enter your PIN.",
          "exampleText": "You are paying ₹150 for tea at Ramesh Tea Stall. Before typing your PIN, you pause to confirm the exact name and amount on your screen.",
          "exampleMock": {
            "kind": "payment-preview",
            "merchantName": "Ramesh Tea Stall",
            "upiId": "rameshteashop@okaxis",
            "amount": 150,
            "note": "Check both lines before you pause and enter your PIN."
          },
          "practiceType": "mock-upi-payment",
          "practiceConfig": {
            "prompt": "Practice paying Ramesh Tea Stall. First check the name and amount, hold steady for the calm 3-second pause, and then enter any 4 digits as your practice PIN.",
            "merchantName": "Ramesh Tea Stall",
            "upiId": "rameshteashop@okaxis",
            "amount": 150,
            "requirePauseSeconds": 3
          },
          "recap": [
            "Check the receiver's name before paying.",
            "Pause for 3 seconds before typing your PIN.",
            "Never rush even if there is a queue."
          ]
        },
        {
          "id": "1.2",
          "title": "Money Out vs. Money In",
          "goldenRule": "Your UPI PIN is only for sending money. Receiving money never needs a PIN.",
          "exampleText": "When you pay a shopkeeper, you type your PIN. When a friend sends you money or a shop refunds you, money arrives automatically without a PIN.",
          "exampleMock": {
            "kind": "two-way-compare",
            "outLabel": "Sending money",
            "outDetail": "Paying tea, rent, or groceries",
            "outRule": "Needs PIN",
            "inLabel": "Receiving money",
            "inDetail": "Getting a refund or a gift",
            "inRule": "No PIN needed"
          },
          "practiceType": "sorting",
          "practiceConfig": {
            "prompt": "Tap Needs PIN or No PIN needed for each everyday situation.",
            "items": [
              {
                "id": "groceries",
                "scenario": "Buying groceries at a local store",
                "amountText": "Pay ₹420",
                "correct": "needs-pin",
                "coachText": "Pause—buying groceries sends money out of your account, so you do need your PIN."
              },
              {
                "id": "refund",
                "scenario": "Getting a refund for a cancelled order",
                "amountText": "Receive ₹300",
                "correct": "no-pin",
                "coachText": "Pause—a refund puts money into your account. Receiving money never needs a PIN."
              },
              {
                "id": "rent",
                "scenario": "Paying monthly house rent to your landlord",
                "amountText": "Pay ₹8,500",
                "correct": "needs-pin",
                "coachText": "Pause—paying rent sends money out of your account, so you need your PIN."
              },
              {
                "id": "gift",
                "scenario": "Receiving a birthday gift from your sister",
                "amountText": "Receive ₹1,000",
                "correct": "no-pin",
                "coachText": "Pause—a gift sends money into your account. Receiving money never needs a PIN."
              }
            ]
          },
          "recap": [
            "Sending money requires your PIN.",
            "Receiving money never requires a PIN.",
            "If someone asks for a PIN to send you money, stop."
          ]
        },
        {
          "id": "1.3",
          "title": "Pending, Failed & No Internet",
          "goldenRule": "If a payment says Pending, wait and check your history—never pay a second time right away.",
          "exampleText": "Sometimes the mobile network is slow. A yellow Pending screen means the bank is still checking. A Failed screen means the money was not sent.",
          "exampleMock": {
            "kind": "status-compare",
            "pendingTitle": "Pending",
            "pendingDetail": "Wait and check your history before trying again.",
            "failedTitle": "Failed",
            "failedDetail": "Money was not sent. Check history to be sure."
          },
          "practiceType": "status-choice",
          "practiceConfig": {
            "prompt": "Look at each payment screen and choose the calm, safe next action.",
            "steps": [
              {
                "id": "pending-case",
                "status": "pending",
                "statusTitle": "Payment Pending",
                "merchant": "Metro Pharmacy",
                "amount": 280,
                "message": "Your bank is still confirming this payment. Internet is slow.",
                "options": [
                  {
                    "id": "wait",
                    "label": "Wait and check history",
                    "isCorrect": true
                  },
                  {
                    "id": "pay-again",
                    "label": "Pay again right away",
                    "isCorrect": false,
                    "coachText": "Pause—if you pay again while a payment is Pending, money can be deducted twice. Always wait and check your history first."
                  }
                ]
              },
              {
                "id": "failed-case",
                "status": "failed",
                "statusTitle": "Payment Failed",
                "merchant": "Fresh Mart",
                "amount": 540,
                "message": "The payment could not be completed. No money should leave your account.",
                "options": [
                  {
                    "id": "check-then-retry",
                    "label": "Check history first, then retry if needed",
                    "isCorrect": true
                  },
                  {
                    "id": "blind-retry",
                    "label": "Retry immediately without checking",
                    "isCorrect": false,
                    "coachText": "Pause—checking your history takes a few seconds and confirms no money was deducted before you retry."
                  }
                ]
              }
            ]
          },
          "recap": [
            "Pending means wait and check later.",
            "Failed means money was not sent.",
            "Always check your history before retrying."
          ]
        },
        {
          "id": "1.4",
          "title": "Check Your Own History",
          "goldenRule": "Only trust the Transaction History inside your own UPI app—never trust someone else's screenshot.",
          "exampleText": "A buyer says they paid ₹650 and shows you a screenshot on their phone. Instead of trusting their screen, you open History inside your own app.",
          "exampleMock": {
            "kind": "history-preview",
            "heading": "Your UPI app",
            "rows": [
              { "name": "Ramesh Tea Stall", "status": "Paid", "amount": "- ₹150" },
              { "name": "Kiran Patel", "status": "Not received", "amount": "₹0" }
            ]
          },
          "practiceType": "history-verify",
          "practiceConfig": {
            "prompt": "A buyer claims they already paid ₹650 and shows a screenshot. Open the History tab inside your own mock UPI app to check the truth.",
            "claimText": "Buyer says: I just sent ₹650. See my screenshot—I am in a hurry.",
            "claimName": "Kiran Patel",
            "claimAmount": 650,
            "transactions": [
              { "name": "Ramesh Tea Stall", "time": "Today, 10:15 AM", "status": "Completed", "amount": "- ₹150" },
              { "name": "City Bus Pass", "time": "Yesterday, 6:40 PM", "status": "Completed", "amount": "- ₹320" },
              { "name": "Meera Sharma", "time": "Yesterday, 2:05 PM", "status": "Received", "amount": "+ ₹500" }
            ],
            "question": "After checking your History, did Kiran Patel's ₹650 arrive?",
            "options": [
              {
                "id": "not-arrived",
                "label": "No, do not hand over the item yet",
                "isCorrect": true
              },
              {
                "id": "trust-claim",
                "label": "Yes, trust the buyer's screenshot",
                "isCorrect": false,
                "coachText": "Pause—screenshots can be edited easily. Because Kiran Patel is not in your own History, the payment has not arrived."
              }
            ]
          },
          "recap": [
            "Screenshots can be faked.",
            "Your own app history is the truth.",
            "Take your time to check before saying yes."
          ]
        }
      ]
    },
    {
      "id": "track-2",
      "title": "Potential Scams",
      "description": "Train calm pattern recognition and the stop-and-reject reflex across common UPI traps.",
      "lessons": [
        {
          "id": "2.1",
          "title": "Scan to Receive & Collect Traps",
          "goldenRule": "Scanning a QR code or accepting a collect request with your PIN always sends money out.",
          "exampleText": "A caller says they are sending you a ₹500 refund and tells you to approve a request with your PIN. In reality, that request pulls ₹500 out of your account.",
          "exampleMock": {
            "kind": "collect-preview",
            "sender": "Refund Desk 24x7",
            "amount": 500,
            "note": "Enter PIN to receive ₹500 refund"
          },
          "practiceType": "safe-or-stop",
          "practiceConfig": {
            "prompt": "Read this request on your mock phone. Decide whether it is safe to continue or if you should stop.",
            "scenarioKind": "collect-request",
            "badge": "Payment request",
            "sender": "QuickRefund Support",
            "amount": "₹500",
            "message": "Enter your UPI PIN to receive your ₹500 refund right now.",
            "options": [
              {
                "id": "stop",
                "label": "Decline and Stop",
                "isCorrect": true,
                "tone": "stop"
              },
              {
                "id": "pay",
                "label": "Enter PIN to receive",
                "isCorrect": false,
                "tone": "neutral",
                "coachText": "Pause—here is the trick used here. The message says 'receive refund', but entering your PIN on a collect request sends ₹500 out of your account. Let's try again."
              }
            ]
          },
          "recap": [
            "Scanning a QR code only sends money out.",
            "A collect request asking for your PIN takes money from you.",
            "Decline any request you did not expect."
          ]
        },
        {
          "id": "2.2",
          "title": "Fake Bank, KYC & Digital Arrest Calls",
          "goldenRule": "Real banks, police, and government officers never ask for your OTP, PIN, or money over a phone or video call.",
          "exampleText": "A caller sounds strict and says your account will be blocked in 10 minutes unless you share an OTP. Real banks never use panic or ask for OTPs on calls.",
          "exampleMock": {
            "kind": "call-preview",
            "caller": "Unknown number (+91 98XXX 00412)",
            "script": "Your bank account will be blocked in 10 minutes. Share your OTP now."
          },
          "practiceType": "safe-or-stop",
          "practiceConfig": {
            "prompt": "A caller claims to be from your bank and asks for your OTP immediately. What should you do first?",
            "scenarioKind": "incoming-call",
            "badge": "Incoming call",
            "sender": "Bank KYC Officer (Unverified)",
            "message": "Your account will be blocked in 10 minutes. Read out the 6-digit OTP we just sent you.",
            "options": [
              {
                "id": "hang-up",
                "label": "Hang up and check the official bank app",
                "isCorrect": true,
                "tone": "stop"
              },
              {
                "id": "share-otp",
                "label": "Share the OTP to keep account open",
                "isCorrect": false,
                "tone": "neutral",
                "coachText": "Pause—scammers use urgency and authority to make people freeze. Real banks and police never ask for your OTP, PIN, or money on a call. Let's try again."
              }
            ],
            "followUpQuestion": {
              "question": "After hanging up, what is the safest way to check if there is really a KYC issue?",
              "options": [
                {
                  "id": "official-app",
                  "label": "Open your official bank app or visit the branch",
                  "isCorrect": true
                },
                {
                  "id": "call-back",
                  "label": "Call back the same unknown number",
                  "isCorrect": false,
                  "coachText": "Pause—calling the same number connects you right back to the scammer. Always use your official bank app or printed card number."
                }
              ]
            }
          },
          "recap": [
            "Urgent threats are a common scam sign.",
            "Never share an OTP or PIN on a call.",
            "Always verify inside your official bank app."
          ]
        },
        {
          "id": "2.3",
          "title": "Fake Customer Care & Screen-Sharing",
          "goldenRule": "Never install screen-sharing apps (like AnyDesk or TeamViewer) for anyone claiming to be customer support.",
          "exampleText": "You search online for a refund helpline and get a chat message asking you to install AnyDesk so they can fix your payment. That lets them see your screen and steal OTPs.",
          "exampleMock": {
            "kind": "chat-preview",
            "sender": "Helpdesk Agent",
            "message": "Download AnyDesk and send the 9-digit code so we can fix your failed payment."
          },
          "practiceType": "safe-or-stop",
          "practiceConfig": {
            "prompt": "Read this support chat message and choose the safe action.",
            "scenarioKind": "chat-message",
            "badge": "Support chat",
            "sender": "Customer Care Helpline",
            "message": "Please download AnyDesk right now so our team can fix your failed payment quickly.",
            "options": [
              {
                "id": "refuse",
                "label": "Refuse and end chat",
                "isCorrect": true,
                "tone": "stop"
              },
              {
                "id": "install",
                "label": "Download AnyDesk to fix it faster",
                "isCorrect": false,
                "tone": "neutral",
                "coachText": "Pause—screen-sharing apps let a stranger watch everything on your phone, including your OTPs and PINs. Real customer care never asks for them. Let's try again."
              }
            ]
          },
          "recap": [
            "Screen-sharing apps expose your private codes.",
            "Real customer care never asks for AnyDesk or TeamViewer.",
            "Only use help inside the official app."
          ]
        },
        {
          "id": "2.4",
          "title": "Fake Payment Screenshot & Overpayment",
          "goldenRule": "If someone claims they sent you extra money by mistake, check your own bank balance first—never trust their screenshot.",
          "exampleText": "A stranger sends a screenshot saying they accidentally sent ₹5,000 instead of ₹1,000 and asks you to send ₹4,000 back right away.",
          "exampleMock": {
            "kind": "screenshot-preview",
            "sender": "Buyer (+91 97XXX 11204)",
            "claimedAmount": "₹5,000",
            "note": "Sent extra by mistake. Please return ₹4,000 now."
          },
          "practiceType": "safe-or-stop",
          "practiceConfig": {
            "prompt": "Someone sends a payment screenshot and asks you to return ₹4,000 right away. What do you tap?",
            "scenarioKind": "overpayment-chat",
            "badge": "Chat message",
            "sender": "Unknown Buyer",
            "message": "I paid ₹5,000 by mistake instead of ₹1,000. Here is my screenshot. Please send ₹4,000 back urgently.",
            "options": [
              {
                "id": "check-balance",
                "label": "Check own balance first and Stop",
                "isCorrect": true,
                "tone": "stop"
              },
              {
                "id": "send-back",
                "label": "Return ₹4,000 to be polite",
                "isCorrect": false,
                "tone": "neutral",
                "coachText": "Pause—here is the trick used here. The screenshot is faked to make you rush. You could send your own ₹4,000 before realizing nothing arrived. Let's try again."
              }
            ]
          },
          "recap": [
            "Fake screenshots look very real.",
            "Always check your own bank balance first.",
            "Never return money you cannot see in your own account."
          ]
        },
        {
          "id": "2.5",
          "title": "Lottery, Cashback & Fee to Win",
          "goldenRule": "Real prizes and cashbacks never ask you to pay a fee or enter your PIN to claim them.",
          "exampleText": "A pop-up claims you won ₹10,000 and only need to pay a ₹99 processing fee. Real rewards never charge money before paying you.",
          "exampleMock": {
            "kind": "popup-preview",
            "title": "You won ₹10,000",
            "note": "Pay ₹99 processing fee now to unlock your prize."
          },
          "practiceType": "safe-or-stop",
          "practiceConfig": {
            "prompt": "This offer pops up on your screen. Choose the safe action.",
            "scenarioKind": "popup-offer",
            "badge": "Pop-up message",
            "sender": "Festival Lucky Draw",
            "amount": "Win ₹10,000",
            "message": "You won ₹10,000 cashback. Pay ₹99 processing fee now to receive it.",
            "options": [
              {
                "id": "close-block",
                "label": "Close and block",
                "isCorrect": true,
                "tone": "stop"
              },
              {
                "id": "pay-fee",
                "label": "Pay ₹99 to claim ₹10,000",
                "isCorrect": false,
                "tone": "neutral",
                "coachText": "Pause—scammers use exciting prizes and tiny fees to bypass caution. Paying a fee sends money out and you never receive a prize. Let's try again."
              }
            ]
          },
          "recap": [
            "Real prizes never charge a processing fee.",
            "Cashbacks never ask for your UPI PIN.",
            "Close and block unexpected prize pop-ups."
          ]
        },
        {
          "id": "2.6",
          "title": "Friend or Family Impersonation",
          "goldenRule": "If a friend or family member messages from a new number asking for urgent money, call them on their saved number first.",
          "exampleText": "You receive a message from an unknown number claiming to be your cousin in an emergency who needs ₹3,000 right away.",
          "exampleMock": {
            "kind": "chat-preview",
            "sender": "New number (+91 91XXX 88210)",
            "message": "It is me, Rohit. My phone broke. Send ₹3,000 urgently to this UPI ID."
          },
          "practiceType": "safe-or-stop",
          "practiceConfig": {
            "prompt": "You see this message from an unknown number claiming to be a close friend. What do you do?",
            "scenarioKind": "chat-message",
            "badge": "Unknown number",
            "sender": "+91 91XXX 88210",
            "message": "Hi, it is Rohit. I am stuck and need ₹3,000 urgently on a new number. Please do not call right now, just send it.",
            "options": [
              {
                "id": "call-saved",
                "label": "Call friend on saved number first",
                "isCorrect": true,
                "tone": "stop"
              },
              {
                "id": "send-urgent",
                "label": "Send ₹3,000 right away to help",
                "isCorrect": false,
                "tone": "neutral",
                "coachText": "Pause—wanting to help loved ones is natural, and scammers count on that. Always call the saved number in your contacts before sending money. Let's try again."
              }
            ]
          },
          "recap": [
            "Unknown numbers can impersonate people you trust.",
            "Call the person on their saved number first.",
            "Pause whenever a message says 'do not call, just pay'."
          ]
        }
      ]
    },
    {
      "id": "track-3",
      "title": "If You Get Scammed",
      "description": "Replace panic with a calm, memorized escape reflex and step-by-step recovery plan.",
      "lessons": [
        {
          "id": "3.1",
          "title": "The Escape Reflex & Refusal Scripts",
          "goldenRule": "Hanging up on a stranger who pressures you is safe, not rude.",
          "exampleText": "You do not owe a stranger an explanation. You can end the call immediately and use one short, pre-written sentence if you need to reply.",
          "exampleMock": {
            "kind": "script-preview",
            "script": "I do not make payments from calls or messages. I will check through my official app."
          },
          "practiceType": "escape-script",
          "practiceConfig": {
            "prompt": "Practice ending a pushy call calmly. First tap End call, then choose your refusal script to copy or read aloud.",
            "caller": "Pushy Caller (Unverified)",
            "callerLine": "Stay on the line. Do not tell anyone and do not hang up until you send the OTP.",
            "scripts": [
              {
                "id": "official-app",
                "text": "I do not make payments from calls or messages. I will check through my official app.",
                "recommended": true
              },
              {
                "id": "family-check",
                "text": "I am hanging up now and checking with my bank or family directly.",
                "recommended": true
              }
            ]
          },
          "recap": [
            "Hanging up protects you—it is never rude.",
            "A short pre-written sentence saves energy under stress.",
            "You can always check calmly after ending the call."
          ]
        },
        {
          "id": "3.2",
          "title": "The First-Hour Action Plan",
          "goldenRule": "If money was lost, act calmly and quickly—do not delete chats or hide it. It is the scammer's fault, not yours.",
          "exampleText": "Keeping screenshots and acting within the first hour gives banks and cybercrime teams the best chance to freeze the money.",
          "exampleMock": {
            "kind": "checklist-preview",
            "steps": [
              "Tell a trusted person",
              "Save screenshots (UTR, UPI ID, chats)",
              "Call 1930 and your bank",
              "Report at cybercrime.gov.in"
            ]
          },
          "practiceType": "ordered-checklist",
          "practiceConfig": {
            "prompt": "Tap the 4 calm recovery steps in order, from first to last.",
            "steps": [
              {
                "order": 1,
                "id": "tell-trusted",
                "label": "Tell a trusted person immediately."
              },
              {
                "order": 2,
                "id": "save-evidence",
                "label": "Take screenshots of the Transaction ID (UTR), UPI ID, and chat or call logs."
              },
              {
                "order": 3,
                "id": "call-1930",
                "label": "Call 1930 (National Cyber Crime Helpline) and your bank's official customer care number."
              },
              {
                "order": 4,
                "id": "file-portal",
                "label": "File a complaint at cybercrime.gov.in."
              }
            ]
          },
          "recap": [
            "Never delete chats or hide what happened.",
            "Save the UTR, UPI ID, and screenshots right away.",
            "Call 1930 and file at cybercrime.gov.in."
          ]
        },
        {
          "id": "3.3",
          "title": "After Reporting & Recovery Scams",
          "goldenRule": "Official cybercrime reporting is always free. Anyone asking for money to recover your lost funds is another scammer.",
          "exampleText": "After reporting, scammers sometimes send messages offering to 'recover your money' for a ₹500 fee. Block them immediately. You can also report suspicious calls on Sanchar Saathi (Chakshu).",
          "exampleMock": {
            "kind": "recovery-preview",
            "sender": "Cyber Recovery Agent",
            "message": "Pay ₹500 now and we will recover your lost money in 2 hours.",
            "portalNote": "Report scam calls/messages free at sancharsaathi.gov.in (Chakshu)."
          },
          "practiceType": "recovery-scam",
          "practiceConfig": {
            "prompt": "A stranger messages you after a scam offering to get your money back for ₹500. Choose the safe action.",
            "sender": "Online Fund Recovery Expert",
            "message": "We saw your complaint. Pay a ₹500 advance fee and we will recover all your lost money today.",
            "options": [
              {
                "id": "block",
                "label": "Block and ignore",
                "isCorrect": true,
                "tone": "stop"
              },
              {
                "id": "pay-recovery",
                "label": "Pay ₹500 to recover money",
                "isCorrect": false,
                "tone": "neutral",
                "coachText": "Pause—official cybercrime reporting is completely free. Anyone who asks for a fee to recover lost funds is running a second scam. Let's try again."
              }
            ],
            "resourceTitle": "Official free reporting portals (India)",
            "resources": [
              {
                "name": "National Cyber Crime Helpline",
                "detail": "Call 1930 or visit cybercrime.gov.in"
              },
              {
                "name": "Sanchar Saathi (Chakshu)",
                "detail": "Report suspected scam calls or messages even when no money was lost"
              }
            ]
          },
          "recap": [
            "Official cybercrime reporting is always free.",
            "Block anyone who asks for money to recover lost funds.",
            "Use Sanchar Saathi (Chakshu) to report suspicious calls or messages."
          ]
        }
      ]
    }
  ]
};
