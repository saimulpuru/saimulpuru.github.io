# Sai's Time & Space — Integrated Visual Edition

A scalable Three.js portfolio containing the complete Phase 1 journey, Phase 2 camera gestures, Phase 3 voice navigation, and the macro-to-micro visual system.

## Visual journey

- Each project card now occupies one rectangular 3D portal frame. The earlier duplicate 3D title panel and circular project gate have been removed.
- The background moves gradually from a dark cosmic star field to a pale molecular environment. The cosmic half now includes two star-depth layers, three slowly rotating planetary landmarks, rings and orbiting moons.
- Stars, planets, portal frames and molecular structures continue moving subtly while the visitor rests at a project stop.
- Typography begins with lightweight Geologica and moves toward the editorial serif Newsreader for the oldest work and Contact.
- The homepage title is lighter, tighter and less oversized.
- Controls, tags and cards use restrained lines and square corners rather than heavy glass, gradients and pill styling.
- Project panels use fixed contrast-safe foreground and background palettes, independent of the changing world behind them.
- A Contact control beneath Narration flies directly to the final stop. The earlier Macro/Micro progress meter has been removed.
- Google Fonts, Three.js, MediaPipe and YouTube still require an internet connection when previewing the direct-open version.

## Preview locally

You can extract the ZIP and double-click `index.html` to preview the visual experience. Keep the complete folder structure together and remain connected to the internet so Three.js, MediaPipe, speech recognition and YouTube can load.

For reliable camera permissions, use a local server:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.

Camera and microphone access require HTTPS when deployed. `localhost` is accepted by modern browsers for development; direct `file://` sensor and speech access varies by browser.

## Voice navigation mode

Select **Voice** on the homepage, review the command guide, and enable the microphone:

- say “Next”: next project;
- say “Back”: previous project;
- say “Home”: return home.

The microphone stream drives a 640 × 480 waveform and frequency visualizer rendered in a smaller responsive overlay. The command transcript and accepted command are displayed underneath it. Recognition restarts automatically after periods of silence, while a cooldown prevents the same utterance from triggering repeated navigation.

Voice recognition uses the browser's Web Speech API. The implementation first checks for an on-device `en-US` recognizer, offers the browser a one-time language-pack installation when supported, and otherwise falls back to its online speech service. It also feeds the already-authorized microphone track directly into recognition where the browser supports that API and gives extra recognition weight to “Next”, “Back”, and “Home”.

Browser support varies, so an up-to-date Chrome or Edge browser is recommended for initial testing. The overlay reports each recognition stage—microphone connected, sound detected, speech detected, transcript, and browser error—so a working visualizer can no longer hide a failed recognizer. Some fallback browser services may send microphone audio to their provider for transcription; the portfolio itself does not store recordings. Manual wheel, touch and keyboard navigation remain available.

On the first Voice activation, wait if the overlay says it is downloading the browser's English speech model. Once it says **On-device recognizer ready** or **Browser service listening**, say one command at a time and pause briefly between commands.

Spoken page narration is switched off while the microphone is listening to prevent the site's own voice from activating commands. The narration control becomes available again after voice mode is stopped.

## Camera gesture mode

Select **Camera** on the homepage, review the gesture guide, and enable the front camera:

- blink both eyes once: next project;
- raise the eyebrows: previous project;
- smile briefly: return home.

The camera preview is displayed at 640 × 480 input resolution in a smaller responsive overlay. A short neutral-expression calibration adapts the thresholds to the visitor, while score smoothing and a cooldown reduce accidental repeated navigation.

Camera frames are processed in the visitor's browser using MediaPipe Face Landmarker blendshapes. This portfolio does not record or upload the video. Manual wheel, touch and keyboard navigation continue to work while gesture mode is active. The preview's close button stops every camera track immediately.

## Edit projects

All project titles, years, descriptions, images, YouTube IDs and external links live in:

`scripts/projects.js`

To add a project, duplicate one object in the `projects` array and update its values. The HTML stop, 3D station, narration text, progress count and route point are generated automatically.

## Media strategy

- Project images are optimized WebP files in `assets/images/`.
- Each main YouTube video uses a click-to-load privacy-enhanced embed. No YouTube player loads until a visitor presses Play.
- Extra videos, GitHub repositories and articles remain lightweight external links.
- The CV is in `assets/docs/`.

## Narration

Phase 1 uses the browser's built-in Web Speech API and prefers an available English female voice. Browsers block audible autoplay before a visitor interacts, so narration begins only after the visitor presses **Narration off** once. It then reads each project automatically as the visitor arrives.

For a consistent ElevenLabs voice later, generate narration as audio files during the build process and play those static files. Do not place an ElevenLabs API key in browser JavaScript.

## Contact-page data

The current build displays only privacy-preserving, browser-local journey measurements:

- approximate scroll distance for the current browser session;
- project stops reached;
- an explicit statement that no IP location is stored.

A global visitor and aggregate-distance counter needs a small serverless database endpoint. It can be connected in a later deployment phase without storing IP addresses.

## Deploy to luxlab.in

Upload the contents of this folder—not the enclosing folder—to the hosting document root so `index.html` is at the root. The Three.js import and YouTube embeds require HTTPS in production; enable the hosting provider's SSL certificate before launch.
