# Hyperframes Composition Brief: TripSync

## Objective
Create a short launch-style brag video for TripSync.

## Output
- Composition directory: `brag-output/composition/`
- Rendered video: `brag-output/brag.mp4`
- Format: vertical - 1080x1920
- Duration: 20 seconds

## Source Material
- Project root: `C:\Users\sk281\OneDrive\Desktop\Node\Travel Buddy`
- Primary files read: `README.md`, `frontend/index.html`, `frontend/src/index.css`, `frontend/src/pages/HomePage.jsx`, `frontend/src/pages/TripsPage.jsx`, `frontend/src/pages/TripDetailsPage.jsx`, `frontend/src/components/TripAiPlanner.jsx`, `frontend/src/components/TripChat.jsx`, `frontend/src/components/expenses/ExpenseDashboard.jsx`
- Product name: TripSync
- Tagline / strongest claim: "Plan together. Travel together."
- Key UI or visual moment to recreate: group trip card -> AI compatibility approval -> itinerary/chat/expenses unlocked.
- Copy that must appear verbatim:
  - Plan together. Travel together.
  - Find travel buddies who match the way you actually travel.
  - AI compatibility
  - Shared trip itinerary
  - Trip chat
  - Recent Expenses

## Creative Direction
- Tone preset: polished
- Creative direction: quiet premium product film for collaborative travel
- Interpretation: slower reveals, restrained typography, clean product surfaces, and sparse audio.
- Angle: TripSync brings trust and coordination to group trips by turning trip discovery, member approval, planning, chat, and expenses into one clear flow.
- Hook: TripSync wordmark and "Plan together. Travel together." over a refined Manali trip card.
- Outro / punchline: TripSync. Group trips, without the group chaos.
- Avoid:
  - Generic SaaS language
  - Abstract filler visuals
  - Unrelated visual redesign

## Visual Identity
- Background: #f8fafc
- Text: #020617
- Accent: #0f766e
- Display font: Inter, ui-sans-serif, system-ui
- Body font: Inter, ui-sans-serif, system-ui
- Visual references from the project: slate-50 page background, white rounded panels, slate borders, teal uppercase labels, emerald success badges, black CTA buttons, chat bubbles, expense balance cards.

## Storyboard
Use the storyboard in `brag-output/brag-plan.md` as the creative contract.

Scene summary:
1. Name / Promise - 4s - TripSync, tagline, Manali winter trek card.
2. Compatibility Gate - 5s - admin review, AI compatibility 92%, accepted.
3. Shared Planning Surface - 6s - AI itinerary, chat, expense splitter panels.
4. Outcome / Logo - 5s - flow status stack and final logo.

## Audio
- Audio role: warm bed with sparse professional accents
- Audio arc: gentle bed begins immediately, accents land on major UI reveals, music fades under final logo.
- Music: `happy-beats-business-moves-vol-12-by-ende-dot-app.mp3`
- Music treatment: volume around 0.25-0.35, fade out in final 1.2s.
- Music cue guidance: bundled preset copied to `assets/music/cues/happy-beats-business-moves-vol-12-by-ende-dot-app.music-cues.md/json`; use cues near 3.27s, 8.74s, and 17.47s if they support readability.
- Audio-reactive treatment: subtle; card shadow/accent warmth may breathe with music RMS if extraction is available.
- Audio-coupled moments:
  - Scene 1 hero card - soft reveal accent
  - Scene 2 compatibility score and accept action - click plus soft confirmation
  - Scene 3 three panels - gentle drop accents
  - Scene 4 final logo - soft bell
- SFX selection guidance: choose lower-risk polished sounds from `sfx-analysis.md`; copied examples include `interface/bong_001.ogg`, `interface/drop_001.ogg`, `interface/click_003.ogg`, `impact/impactSoft_medium_001.ogg`, `impact/impactBell_heavy_000.ogg`.
- SFX analysis guidance: `C:\Users\sk281\.agents\skills\brag\assets\sfx\sfx-analysis.md`
- Exact SFX choice: Hyperframes should choose filenames, timestamps, density, and volume based on the implemented animation.
- Audio files: copied into `brag-output/composition/assets/`

## Hyperframes Instructions
Use native Hyperframes conventions for timing and rendering. Requirements:
- Show at least one real UI, copy, or visual element from the source project.
- Keep all text readable in the final render.
- Keep the video within 15-25 seconds.
- Include the planned music/SFX layer unless audio is unavailable.
- Treat music cue metadata as optional timing hints.
- Use SFX to support motion and interaction with restraint.
- Major reveals may move toward nearby strong cues within about 0.15s.
- Use local assets for audio.
- Run `npx hyperframes check` before render.
