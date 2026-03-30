# Hanshin Global Bridge - Requirements

## Project Overview
Hanshin Global Bridge is an international exchange platform for Hanshin University students (Korean and International).

## Core Features (MVP)
1. **User Management (Auth)**
   - [x] Supabase Auth integration
   - [x] User registration with metadata (name, student_id, department, nationality, role)
   - [x] Email/Password login
   - [x] Automatic profile creation (via Supabase triggers)
   - [ ] Social login (optional/future)

2. **Profiles**
   - [x] Base profile structure
   - [ ] Profile editing (bio, interests, language skills)
   - [ ] Profile image upload

3. **Community & Matching**
   - [ ] Find Friends (filtering by nationality, department, interests)
   - [ ] Lightning Meetups (real-time gathering)
   - [ ] Small Groups (clubs)

4. **Communication**
   - [ ] Real-time Chat (Supabase Realtime)

## Current Status (2026-03-18)
- Frontend: Vite + React + TypeScript + TailwindCSS
- Backend: Supabase (PostgreSQL, Auth, Storage, Realtime)
- Done: Supabase connection, Auth UI (Signup/Login), Initial Routing
- In Progress: Profile management and user matching logic
