# VoteSync – Real-Time Voting and Polling System

VoteSync is a simple browser-based polling application. A user can create a poll with 2–6 choices, share its six-character code, and let other users vote. Vote totals and percentages refresh automatically when new votes are recorded.

## Features
- Create polls and share a poll code or URL
- Join an existing poll
- Submit one vote per browser identity per poll
- View vote totals and percentages
- Receive live vote updates through Supabase Realtime
- Responsive layout for desktop and mobile

## Technology
HTML, CSS, JavaScript, Supabase Database, Supabase Realtime.

## Setup
1. Create a free Supabase project at https://supabase.com.
2. Open **SQL Editor**, create a new query, paste the contents of `supabase-setup.sql`, and run it.
3. Open **Project Settings → API**. Copy the Project URL and the anon/public key.
4. Open `app.js`. Replace `PASTE_YOUR_SUPABASE_PROJECT_URL_HERE` and `PASTE_YOUR_SUPABASE_ANON_KEY_HERE` with your project values.
5. Open `index.html` using a local development server (for example, VS Code Live Server), or deploy the folder to a static host such as Vercel.
6. Test on two separate browsers/devices: create a poll in one, join using its code in the other, and cast a vote. Results should update without a page refresh.

## Important security note
This is an educational demonstration. The browser anon key is designed to be public, but never place a Supabase `service_role` key in frontend code. The included policies permit public poll and vote reading/creation. The one-vote restriction is based on a browser-generated identifier and is not strong identity verification; users can bypass it by clearing browser storage or using another browser/device. Do not use this setup for official, high-stakes, or confidential elections. For production, add authenticated users, server-side validation, rate limits, and stronger abuse prevention.

## Repository
After uploading this project to GitHub, paste the repository URL here:
`[PASTE YOUR GITHUB REPOSITORY URL]`
