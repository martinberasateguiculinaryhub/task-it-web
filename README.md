# Task It! — web

Responsive web (PWA) version of **Task It!**: one-off tasks and routines in one place, with tags and reminders. English and Spanish.
Versión web responsive (PWA) de **Task It!**: tareas esporádicas y rutinas, con etiquetas y recordatorios. Inglés y español.

No build step, no dependencies: plain HTML, CSS and JavaScript modules.

## Run it / Ejecutar

```bash
npm start        # python3 -m http.server 8080  →  http://localhost:8080
npm test         # unit tests for the date/routine logic (node --test)
```

It must be served over `http://localhost` or `https://` (service worker and notifications don't work from `file://`).

## Publish with GitHub Pages / Publicar

Repo **Settings → Pages → Deploy from a branch → `main` / root**. (GitHub Pages on private repos needs a paid plan; otherwise make the repo public.) Everything uses relative paths, so it works under `https://<user>.github.io/<repo>/`.

## Features

- One-off tasks and routines (every N days, on chosen weekdays, every N months). Completing a routine schedules the next occurrence.
- Tabs: Today / Upcoming / Routines / Done. Tag filter. Undo after completing or deleting.
- Optional reminder time per task.
- Light / dark / auto theme, English / Spanish, installable and works offline.
- Responsive: single column on phones, grid on tablets, sidebar layout on desktop.

## Limitations

- **Reminders only fire while the app is open** (a tab or the installed app). Browsers can't wake a closed page without a push server, which this project deliberately doesn't have. The Android app uses real alarms.
- **Data lives in this browser** (`localStorage`). Clearing site data deletes it, and it doesn't sync with the Android app. Use *Settings → Export / Import* to back up or move tasks.

## Layout

```
index.html  styles.css  sw.js  manifest.webmanifest
src/logic.js      pure date/recurrence/list logic (tested)
src/i18n.js       EN/ES strings
src/store.js      localStorage + JSON export/import
src/reminders.js  Notification API
src/app.js        UI
test/             node:test
```

## Credits

Fonts: Sora and Manrope, SIL Open Font License 1.1 (`fonts/OFL-*.txt`).
