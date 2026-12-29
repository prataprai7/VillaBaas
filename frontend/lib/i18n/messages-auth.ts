/** Logging in, making an account, the terms and the privacy policy. [English, Nepali], like messages.ts. */
export const AUTH_MESSAGES = {
  // Shared by the forms
  "auth.email": ["Email", "इमेल"],
  "auth.emailHint": ["you@example.com", "you@example.com"],
  "auth.emailMissing": ["Enter your email.", "इमेल राख्नुहोस्।"],
  "auth.emailWrong": ["Check your email. It should look like you@example.com.", "इमेल जाँच्नुहोस्। you@example.com जस्तो हुनुपर्छ।"],
  "auth.password": ["Password", "पासवर्ड"],
  "auth.show": ["Show password", "पासवर्ड देखाउनुहोस्"],
  "auth.hide": ["Hide password", "पासवर्ड लुकाउनुहोस्"],
  "auth.newPasswordHint": ["Choose a password", "पासवर्ड राख्नुहोस्"],
  "auth.newPasswordMissing": ["Choose a password.", "पासवर्ड राख्नुहोस्।"],
  "auth.passwordWeak": ["Your password needs all three of these.", "पासवर्डमा यी तीनवटै चाहिन्छ।"],
  "auth.rules": ["Your password needs", "पासवर्डमा चाहिने कुरा"],
  "auth.rule.length": ["8 characters", "८ अक्षर"],
  "auth.rule.capital": ["A capital letter", "ठूलो अक्षर (A–Z)"],
  "auth.rule.number": ["A number", "अङ्क (0–9)"],
  "auth.rule.met": ["Done:", "पुग्यो:"],
  "auth.rule.open": ["Still needed:", "अझै चाहिन्छ:"],

  // Log in
  "login.title": ["Welcome back", "फेरि स्वागत छ"],
  "login.meta": ["Log in", "लग इन"],
  "login.new": ["New to VillaKhoj?", "VillaKhoj मा नयाँ हुनुहुन्छ?"],
  "login.toSignup": ["Create an account", "खाता खोल्नुहोस्"],
  "login.toBook": ["Log in to book {villa}.", "{villa} बुक गर्न लग इन गर्नुहोस्।"],
  "login.toTrips": ["Log in to see your trips.", "आफ्ना यात्रा हेर्न लग इन गर्नुहोस्।"],
  "login.passwordHint": ["Your password", "तपाईंको पासवर्ड"],
  "auth.passwordMissing": ["Enter your password.", "पासवर्ड राख्नुहोस्।"],
  "login.keep": ["Keep me logged in", "लग इन रहिरहनुहोस्"],
  "login.forgot": ["Forgot password?", "पासवर्ड बिर्सनुभयो?"],
  "login.go": ["Log in", "लग इन"],
  "login.going": ["Logging in…", "लग इन हुँदै…"],
  "auth.wrong": [
    "That email and password don’t match. Check both and try again.",
    "इमेल र पासवर्ड मिलेन। दुवै जाँचेर फेरि प्रयास गर्नुहोस्।",
  ],

  // Create an account
  "signup.title": ["Create your account", "आफ्नो खाता खोल्नुहोस्"],
  "signup.have": ["Already have one?", "पहिल्यै खाता छ?"],
  "signup.toBook": ["Sign up to book {villa}.", "{villa} बुक गर्न खाता खोल्नुहोस्।"],
  "signup.name": ["Full name", "पूरा नाम"],
  "signup.nameHint": ["As on your ID", "परिचयपत्रमा भएजस्तै"],
  "auth.nameMissing": ["Enter your full name.", "पूरा नाम राख्नुहोस्।"],
  "auth.nameShort": ["Enter your first and last name.", "नाम र थर दुवै राख्नुहोस्।"],
  "auth.emailTaken": [
    "This email already has an account. Log in, or use another email.",
    "यो इमेलको खाता पहिल्यै छ। लग इन गर्नुहोस्, वा अर्को इमेल राख्नुहोस्।",
  ],
  "auth.signupRefused": ["We couldn’t create your account. Check what you typed.", "खाता खोल्न सकिएन। लेखेको कुरा जाँच्नुहोस्।"],
  "signup.go": ["Create account", "खाता खोल्नुहोस्"],
  "signup.going": ["Creating your account…", "खाता बनाउँदै…"],
  "signup.agree": ["By signing up, you agree to the", "खाता खोलेर तपाईं सहमत हुनुहुन्छ:"],
  "signup.terms": ["terms", "सर्त"],
  "signup.and": ["and", "र"],
  "signup.privacy": ["privacy policy", "गोपनीयता नीति"],
  "signup.newTab": ["opens in a new tab", "नयाँ ट्याबमा खुल्छ"],

  // Forgot password
  "forgot.title": ["Reset your password", "पासवर्ड नयाँ बनाउनुहोस्"],
  "forgot.lead": ["Enter your email and we’ll send you a link to choose a new one.", "इमेल राख्नुहोस्, नयाँ पासवर्ड राख्ने लिंक पठाउँछौँ।"],
  "forgot.go": ["Send reset link", "लिंक पठाउनुहोस्"],
  "forgot.going": ["Sending the link…", "लिंक पठाउँदै…"],
  "forgot.back": ["Back to log in", "लग इनमा फर्कनुहोस्"],
  "forgot.sent": ["Check your email", "इमेल हेर्नुहोस्"],
  "forgot.sentText": [
    "If {email} has an account, a reset link is on its way. It works for 15 minutes.",
    "{email} को खाता छ भने, पासवर्ड बदल्ने लिंक आउँदै छ। लिंक १५ मिनेट चल्छ।",
  ],
  "forgot.nothing": ["Nothing there? Look in your spam folder, or try again.", "आएन? स्प्याम फोल्डर हेर्नुहोस्, वा फेरि प्रयास गर्नुहोस्।"],
  "forgot.again": ["Use another email", "अर्को इमेल राख्नुहोस्"],

  // Choose a new password, from the link in the email
  "reset.title": ["Choose a new password", "नयाँ पासवर्ड राख्नुहोस्"],
  "reset.lead": ["You’ll use it the next time you log in.", "अर्को पटक लग इन गर्दा यही चाहिन्छ।"],
  "reset.password": ["New password", "नयाँ पासवर्ड"],
  "reset.go": ["Save password", "पासवर्ड सेभ गर्नुहोस्"],
  "reset.going": ["Saving…", "सेभ हुँदै…"],
  "auth.linkOld": [
    "This link no longer works. Links last 15 minutes and work once.",
    "यो लिंक अब चल्दैन। लिंक १५ मिनेट मात्र चल्छ, र एकपटक मात्र।",
  ],
  "reset.newLink": ["Send me a new link", "नयाँ लिंक पठाउनुहोस्"],
  "reset.done": ["Your password is changed", "पासवर्ड बदलियो"],
  "reset.doneText": ["Log in with your new password.", "नयाँ पासवर्डले लग इन गर्नुहोस्।"],

  // Terms. Draft wording: a lawyer still has to check both pages.
  "legal.draft": ["Draft wording, to be checked by a lawyer before launch.", "मस्यौदा मात्र, सुरु गर्नुअघि वकिलले जाँच्नुपर्ने।"],
  "legal.questions": ["Questions? Write to", "प्रश्न छ? यहाँ लेख्नुहोस्:"],
  "terms.title": ["Terms", "सर्तहरू"],
  "terms.lead": ["What you agree to when you book a villa through VillaKhoj.", "VillaKhoj बाट भिल्ला बुक गर्दा तपाईं सहमत हुने कुरा।"],
  "terms.account": ["Your account", "तपाईंको खाता"],
  "terms.accountText": [
    "Use your real name and an email you can open. Keep your password to yourself. You can ask us to close your account at any time.",
    "आफ्नो वास्तविक नाम र खोल्न सक्ने इमेल राख्नुहोस्। पासवर्ड कसैलाई नदिनुहोस्। खाता जुनसुकै बेला बन्द गर्न भन्न सक्नुहुन्छ।",
  ],
  "terms.request": ["Requesting a villa", "भिल्लाको अनुरोध"],
  "terms.requestText": [
    "A request is not yet a booking. The host checks the calendar and confirms your dates first.",
    "अनुरोध भनेको अझै बुकिङ होइन। होस्टले पहिले पात्रो हेरेर मिति पक्का गर्छन्।",
  ],
  "terms.pay": ["Paying", "भुक्तानी"],
  "terms.payText": [
    "You pay nothing until the host confirms. An advance then books the villa, and the amount is shown before you pay. You pay on Khalti’s own page.",
    "होस्टले पक्का नगरेसम्म केही तिर्नुपर्दैन। त्यसपछि अग्रिम रकम तिरेर भिल्ला बुक हुन्छ, र रकम तिर्नुअघि देखाइन्छ। भुक्तानी Khalti कै पृष्ठमा हुन्छ।",
  ],
  "terms.change": ["Changing your plans", "योजना बदल्दा"],
  "terms.changeText": [
    "Each villa sets its own rule for refunds. You see it on the villa’s page, or from the host before you pay.",
    "फिर्ताको नियम हरेक भिल्लाको आफ्नै हुन्छ। भिल्लाको पृष्ठमा देख्नुहुन्छ, वा तिर्नुअघि होस्टले बताउँछन्।",
  ],
  "terms.stay": ["During your stay", "बसाइका बेला"],
  "terms.stayText": [
    "Follow the house rules, and bring no more guests than you booked for.",
    "घरका नियम मान्नुहोस्, र बुक गरेभन्दा बढी पाहुना नल्याउनुहोस्।",
  ],
  "terms.other": ["Read the privacy policy", "गोपनीयता नीति पढ्नुहोस्"],

  // Privacy. Says what the code does: change it when that changes.
  "privacy.title": ["Privacy policy", "गोपनीयता नीति"],
  "privacy.lead": ["What we keep about you, why, and who can see it.", "तपाईंबारे हामी के राख्छौँ, किन, र कसले देख्छ।"],
  "privacy.keep": ["What we keep", "हामी के राख्छौँ"],
  "privacy.keepText": [
    "Your name and email, and a photo if you add one. When you request a villa: your phone number, dates, group size and message. Your password is stored scrambled, so we can’t read it.",
    "तपाईंको नाम र इमेल, अनि राख्नुभयो भने फोटो। भिल्ला माग्दा: फोन नम्बर, मिति, पाहुना संख्या र सन्देश। पासवर्ड नबुझिने बनाएर राखिन्छ, हामी पढ्न सक्दैनौँ।",
  ],
  "privacy.why": ["Why we keep it", "किन राख्छौँ"],
  "privacy.whyText": [
    "To send your requests to hosts, to show you your trips, and to help if something goes wrong.",
    "होस्टलाई अनुरोध पठाउन, तपाईंका यात्रा देखाउन, र केही समस्या परे मद्दत गर्न।",
  ],
  "privacy.who": ["Who can see it", "कसले देख्छ"],
  "privacy.whoText": [
    "Our team, and the host of a villa you request. Other guests never see it.",
    "हाम्रो टोली, र तपाईंले मागेको भिल्लाको होस्टले। अरू पाहुनाले कहिल्यै देख्दैनन्।",
  ],
  "privacy.pay": ["If you pay", "भुक्तानी गर्दा"],
  "privacy.payText": [
    "You pay on Khalti’s own page. We give Khalti your name, email and phone number, and Khalti tells us the amount and whether it went through. We never see your PIN or your bank login.",
    "भुक्तानी Khalti कै पृष्ठमा हुन्छ। हामी Khalti लाई तपाईंको नाम, इमेल र फोन नम्बर दिन्छौँ, र Khalti ले हामीलाई रकम र भुक्तानी भयो कि भएन बताउँछ। तपाईंको PIN वा बैंक लग इन हामी कहिल्यै देख्दैनौँ।",
  ],
  "privacy.others": ["Companies that help us", "हामीलाई सघाउने कम्पनी"],
  "privacy.othersText": [
    "Resend delivers our emails. Google’s Gemini answers what you ask the assistant, so don’t write private things there. Other companies run our servers and database.",
    "हाम्रा इमेल Resend ले पुर्‍याउँछ। सहायकलाई सोधेको कुराको जवाफ Google को Gemini ले दिन्छ, त्यसैले त्यहाँ निजी कुरा नलेख्नुहोस्। हाम्रा सर्भर र डाटाबेस अरू कम्पनीले चलाउँछन्।",
  ],
  "privacy.cookies": ["Cookies", "कुकी"],
  "privacy.cookiesText": [
    "We use them to keep you logged in and to remember your language, light or dark look, and that you have seen the opening curtain. None are for ads.",
    "लग इन राख्न, अनि भाषा, उज्यालो वा अँध्यारो रूप, र सुरुको पर्दा देखिसकेको कुरा सम्झन प्रयोग गर्छौँ। विज्ञापनका लागि एउटा पनि छैन।",
  ],
  "privacy.choices": ["Your choices", "तपाईंका अधिकार"],
  "privacy.choicesText": [
    "You can ask for a copy of your details, correct them, or have them deleted.",
    "आफ्नो विवरणको प्रति माग्न, सच्याउन वा हटाउन लगाउन सक्नुहुन्छ।",
  ],
  "privacy.other": ["Read the terms", "सर्तहरू पढ्नुहोस्"],
} as const;
