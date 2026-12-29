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
The public and booking pages (landing, villas, villa details, booking, my trips) use the shared styles in frontend/components/site/site.css. The older auth, dashboard and admin pages use inline styling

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
The team answers requests under Bookings in the admin panel (/admin/bookings) after calling the host. Refunds are sent by hand from Khalti's merchant page, then marked as sent there. Set BOOKINGS_EMAIL in backend/.env to get an email for each request.

What a host asks for first and until when cancelling is free is in backend/src/utils/terms.util.ts and frontend/lib/terms.ts. Change both together. Khalti sends guests back to FRONTEND_URL/trips/payment unless KHALTI_RETURN_URL says otherwise.

Accounts
Log in, sign up and the password pages are in frontend/components/auth, their texts in frontend/lib/i18n/messages-auth.ts. Set EMAIL_FROM in backend/.env to a sender on a domain verified in Resend, or guests get no email. Set NEXT_PUBLIC_CONTACT_EMAIL for the website to show an address on the terms and privacy pages. Both texts are a draft that a lawyer has to check.

Tests
Backend: npm test in backend/
Website: npx playwright test in frontend/, after "npm run seed:test" in backend/. The unit tests alone: npx playwright test tests/unit --project chromium
