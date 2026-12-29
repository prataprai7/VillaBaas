VillaKhoj
VillaKhoj is a full-stack luxury villa rental and booking platform I built for the Nepali market. It connects travelers with verified villa listings through real-time availability, secure payments, and an AI-powered assistant.
Live: villabaas.com.np / villa-baas.vercel.app

The Problem
Right now, renting a luxury villa in Nepal is a pretty fragmented experience. Listings are scattered across Facebook groups and WhatsApp chains, there's no reliable way to check real-time availability, and payments are usually handled through informal bank transfers with no instant confirmation.
I built VillaKhoj to fix this. It's a unified platform with real listings, live availability, and a payment flow that confirms your booking the moment payment clears, using Khalti, which is already trusted across Nepal.

Features
-Villa listings with real MongoDB-backed data, image galleries, and Google Maps location embeds
-Booking system with real-time availability
-Stay requests: the guest asks for dates, the host has 24 hours to answer, then the guest pays the advance within 24 hours and the rest later. Guests follow it all in My trips (/trips)
-Khalti payment integration, going from initiate to redirect to server-side verification to confirmed    booking
-Authentication with signup/login, JWT sessions, and a forgot/reset password flow (SHA-256 hashed tokens, 15 minute expiry)
-AI assistant widget powered by Gemini, with a graceful fallback if the API fails
-Cross-platform mobile app built with Flutter using Riverpod, Hive, and Dio
Admin dashboard for managing villas and bookings, kept separate from the public-facing API

Tech Stack

Frontend (Web)
Next.js (App Router) with TypeScript
The public and booking pages (landing, villas, villa details, booking, my trips, hosting) use the shared styles in frontend/components/site/site.css. The older auth, dashboard and admin pages use inline styling

Backend
Express with TypeScript
Layered architecture: Controller to Service to Repository
Mongoose for MongoDB, Zod for validation, JWT for auth, Multer for uploads, Nodemailer for emails

Database and Infra

-MongoDB Atlas
-Frontend deployed on Vercel
-Backend deployed on Render
-Domain (villabaas.com.np) managed through Cloudflare

Architecture
The Next.js client talks to the Express API, which is organized as Controller to Service to Repository and connects to MongoDB Atlas. The backend also integrates with Khalti for payments and Gemini for the AI assistant. The Flutter mobile app talks to the same Express API as the web client.

Every API response follows the same structure:
status, success, message, data

Villa data
Run "npm run seed:villakhoj" in backend/ to add the 17 VillaKhoj villas to the database that MONGODB_URL points to. It never deletes a villa and keeps changes made in the admin panel. Add "-- --hide-older" to hide other villas, or "-- --update" to write the prices, photos and texts again.

What a price covers (how many guests, which days) is in backend/src/utils/pricing.util.ts and frontend/lib/pricing.ts. Change both together.

Booking and payment
Hosts with an account answer their own requests (see Hosts). For the others, the team calls the host and answers under Bookings in the admin panel (/admin/bookings). Refunds are sent by hand from Khalti's merchant page, then marked as sent there. Set BOOKINGS_EMAIL in backend/.env to get an email for each request.

What a host asks for first and until when cancelling is free is in backend/src/utils/terms.util.ts and frontend/lib/terms.ts. Change both together. Khalti sends guests back to FRONTEND_URL/trips/payment unless KHALTI_RETURN_URL says otherwise.

Hosts
Hosts see their requests, calendar and prices under /host. The team decides who that is: open a villa in the admin panel, fill in the host's name, email and phone, and the host gets a link to choose a password. The page also shows that link, so it can be sent another way. There is no host role: an account is a host when a villa is linked to it and somebody opened a link sent to its email.

VillaKhoj keeps 10% of each booking, set in backend/src/utils/fee.util.ts. Money is not yet sent to hosts by the website. Nights that a host blocks are stored with the booked nights, so nobody can book them. The seed never changes the prices of a villa that has a host.

Anybody with an account can add a villa at /list-your-villa. It is saved while they type and goes to the team, who find it under New villas in the admin panel (/admin/listings) and either put it on the site or ask for changes. BOOKINGS_EMAIL gets an email for each one. Hosts change the page of a villa that is on the site under /host/villa, right away, except its name and place. /host/earnings shows what each paid booking brings, minus the fee.

Photos that hosts add are made smaller in the browser and kept in MongoDB, because the server's own disk is emptied at each deploy. A villa with 20 photos usually takes about 6 MB, and 30 MB at most. Photos added in the admin panel still go to backend/uploads.

Accounts
Log in, sign up and the password pages are in frontend/components/auth, their texts in frontend/lib/i18n/messages-auth.ts. Set EMAIL_FROM in backend/.env to a sender on a domain verified in Resend, or guests get no email. Set NEXT_PUBLIC_CONTACT_EMAIL for the website to show an address on the terms and privacy pages. Both texts are a draft that a lawyer has to check.

Tests
Backend: npm test in backend/
Website: npx playwright test in frontend/, after "npm run seed:test" in backend/. The tests of the host pages and of new villas need a team account in that database, in TEAM_EMAIL and TEAM_PASSWORD, and are skipped without one. The unit tests alone: npx playwright test tests/unit --project chromium
