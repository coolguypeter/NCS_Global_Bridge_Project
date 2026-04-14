# Hanshin Global Bridge - Development Plan

## Phase 1: Infrastructure & Auth (Current)

- [x] Initialize Supabase project
- [x] Setup Frontend environment (Vite/React/TS)
- [x] Implement Supabase client configuration
- [x] Create Signup page with extended user metadata
- [x] Create Login page with email/password
- [x] Setup DB Schema and RLS for `profiles`

## Phase 2: Profile & Social Features

- [ ] Implement Profile Detail page
- [ ] Implement Profile Edit functionality
- [ ] Implement "Find Friends" filtering logic (API integration)

## Phase 3: Real-time Communication

- [ ] Setup Chat schema
- [ ] Implement real-time messaging using Supabase Realtime
- [ ] Implement Meetup/Group creation and joining logic

## Phase 4: Polish & Deployment

- [ ] Final UI/UX refinement
- [ ] Deployment (Vercel/Netlify)
- [ ] Testing & Feedback

## Implementation Notes

- **User Metadata**: Stored in `auth.users` and synced to `public.profiles` via database triggers.
- **Styling**: Consistent Hanshin University branding (Navy/Blue) using TailwindCSS.
