# [Mohamed Charfi](https://mohamedcharfi.com/) — Portfolio

The homepage brings visitors to a studio desk with a locked Mac and iPhone. Both use the same four-digit guest code hidden in the red notebook. Education and Experience share a Three.js stage. Projects opens a Safari-style browser. The Mac also has Finder, Notes, Mail, Preview, Settings and a local Terminal.

## Local development

Use Node.js 20 or later. Run `npm ci`, then `npm run dev` and open [the portfolio](http://127.0.0.1:4321/) in Google Chrome. Useful shortcuts include [the desktop](http://127.0.0.1:4321/#intro), [Projects](http://127.0.0.1:4321/#projects) and [the résumé](http://127.0.0.1:4321/#resume).

Choose **Start with sound** to hear Mohamed introduce himself and give a clue. **Skip intro** jumps to the clue. Starting muted gives an immediate visual prompt. On phones the camera moves toward the iPhone, then pulls back to show the desk. Visitors can tap either device or the notebook during the introduction.

Tap the red notebook to move in close. The pencil rolls aside and the cover opens to a sketch of both devices and the handwritten guest code. **Copy & unlock** enters the code on the iPhone for mobile visitors and on the Mac for desktop visitors. Automatic entry works even when clipboard access is blocked. Press Escape or tap the close button to go back without unlocking.

To enter **1984** manually, tap the monitor and type, or swipe up on the iPhone and use the guest keypad. **?** on the Mac and **Open notebook** on the iPhone return to the clue. Using the notebook from a lock screen always takes visitors back to the device they chose.

The puzzle runs locally. It never reads the system clipboard or sends the code to a server. The same browser remembers a solved puzzle across visits. Use **Apple → Lock Screen** to lock it again, or **Settings → Reset…** to clear the saved visit. Returning from the desk preserves the sound setting and skips the welcome. Use **Help → Replay Welcome** to hear it again. Shared links to apps, projects and the résumé remain public. The clue, welcome and Developer Mode narration use local audio files.

## Using the iPhone

Tap the [iPhone](http://127.0.0.1:4321/#iphone) on the charging stand. Swipe up or tap the lock screen to open it. If you tap the Aura Bot notification first, the phone opens Messages after you solve the notebook puzzle. **Quick access** on a phone takes you to the corresponding iPhone app. The same menu on a desktop opens the desktop apps.

- Swipe left for the second Home Screen, then again for the App Library. Swipe right from the first page for Today View. A mouse drag, trackpad swipe or the left and right arrow keys also change pages. Tap the dots above the dock for a specific Home Screen or the magnifying glass to search.
- Tap the Home bar to leave an app. Swipe up from the bar and pause before lifting, press and hold the bar, or open **App Switcher** from Control Center to see recent apps. Tap a card to resume or flick it up to dismiss it. Swipe along the Home bar to return to the previous app.
- Tap the status icons for Control Center. On desktop, the side buttons control volume, mute and lock. During a film they adjust YouTube audio. Tap the top left corner of the full-screen phone to put it down.
- Open Maps to explore four locations from Mohamed’s résumé. Calendar links milestones to the relevant project or chapter. Files browses the portfolio’s own films, notes, photos and documents. Mail keeps an unsent draft in memory until you close the phone or dismiss the Mail card. **Open in Mail** hands the draft to your email app for review.
- The phone and computer share project playback progress and the Watch later list within this browser. Neither device needs to be open to use the other.

The desk, iPhone and Mac open in light mode from 7 a.m. to 7 p.m. in the visitor’s local time and in dark mode otherwise. The sun or moon on the desk and the switch in Control Center override the theme until reload. The sun changes with local time. The occasional rain is simulated locally and needs no location permission.

Press **D** or click the cube for [Developer Mode](http://127.0.0.1:4321/#developer). Drag to orbit. Pick a model or use the part buttons. Use 1–5 to switch between Final, Lighting, Materials, Wireframe and Parts. Try the Parts slider on the iPhone to separate the layers. In Lighting, click a source to switch it on or off. Press R to reset and Escape to return. Developer Mode uses the original desk geometry and separate inspection materials. Without WebGL, visitors can open [Terminal](http://127.0.0.1:4321/#terminal) from this view.

Double-click a desktop icon or tap it on a phone. Press Space with a file selected for Quick Look and / for Spotlight. Use Escape to leave a view. Click the wallpaper to put windows away and click again to restore them. On a wide desktop, drag a title bar to the left, right or top edge to tile or fill the screen. Double-click the title bar to restore it.

In [Education](http://127.0.0.1:4321/#education), select **Exchange** to fly from EPFL in Lausanne to DTU in Lyngby. Choose a degree to fly back. Tap the globe or press Escape to land immediately. The trip is skipped when reduced motion is enabled. The two campus models are interpretations of [EPFL’s Rolex Learning Center](https://www.epfl.ch/campus/visitors/buildings/rolex-learning-center/building/) and [DTU’s Lyngby campus](https://www.dtu.dk/english/about/campuses/dtu-lyngby-campus).

In [Experience](http://127.0.0.1:4321/#experience), pick a role and click or drag its illustrated badge to turn it over. The eye button brings the badge closer. The illustrations were created for the portfolio.

[Projects](http://127.0.0.1:4321/#projects) opens a searchable video library. Click a thumbnail to play or the title to read the project first. Use the clock on a thumbnail to save it to **Watch later**. Press Enter in the search field to open the first match. Right-click a card for **Open in New Tab**. Each Safari tab remembers its navigation and scroll position. Use the two overlapping squares to switch tabs on a phone.

Each video opens in a YouTube privacy-enhanced embed on demand. The desk goes quiet while a video is open, including during pauses and when choosing another video from **Up next**. Close the player with the × beside the title, change tabs or minimize the window to stop playback and restore the current sound preference. Use **CC** in YouTube to turn on subtitles. The portfolio asks YouTube to turn them off only when playback first starts. The title and control fade timing belong to YouTube.

[MAYA](http://127.0.0.1:4321/#projects/category/maya) has five short descriptions without demos, screenshots or external links. The [EPFL collection](http://127.0.0.1:4321/#projects/category/epfl) includes seven student projects. You can rotate the objects on Aura Home and Aura Bot. For more shortcuts, open [Terminal](http://127.0.0.1:4321/#terminal) and type `help`.

To add a video, set its YouTube link in [content.js](public/four/content.js), add its short title in [safari-library.js](public/rooms/studio/safari-library.js), set its runtime in [films.js](public/rooms/studio/films.js) and put its 16∶9 thumbnail in `public/rooms/studio/posters/<project-id>.webp`. The release includes thumbnails, six stills for Photos and film metadata. YouTube hosts the films. Use an embeddable upload and test it on an HTTP or HTTPS origin.

## Using the desktop

- In Finder, open **Documents** for the résumé and all 15 projects. Select an item and press Space to preview it. **Recents** reflects the current visit.
- Click the green window button for app fullscreen. Move to the top or bottom edge for the menu bar or Dock. Escape restores the previous window position. Control Center also offers browser fullscreen.
- Hover over the green window button to see tiling options. Use Alt + Shift + Left or Right to tile a window and Alt + Shift + Down to restore it.
- Open **Window → Mission Control** to see your windows together. Hold Control and press the backtick key to cycle through open apps. Right-click a Dock icon for app commands.
- Press **/** or **Control + K** to search. **Control + F3** focuses the Dock for arrow-key navigation. Some browser and system shortcuts take precedence.
- Use Control Center to change the site's lighting, brightness and sound. Click the clock to browse the calendar in Lausanne time.

## Desktop design references

The portfolio implements these interaction patterns in its own JavaScript and CSS, with Three.js for the interactive scenes.

- [ThanasOS](https://github.com/Thanas-R/thanas-os/tree/5a430db1abf4c4545c88c717b9eaebb1d789a0ae) informed the app menus, Control Center and window resizing.
- [macOS Portfolio](https://github.com/aakashsharma003/macOS-Portfolio/tree/0375728f04cc14fd94ae0526d4f35b975984319e) informed Finder navigation, Spotlight previews, window tiling and the spring motion in the Dock.
- [glass-ui](https://github.com/crenspire/glass-ui/tree/e74f533689525b60f28aab1c370ee44416dc508f) informed the blur, edge highlights and tinting of translucent panels and the Dock.

## Static release

Netlify builds the main branch using the settings in [netlify.toml](netlify.toml).

1. Run `npm run build`. The build bundles the Mac edition and copies the public assets to `dist/`. Previous builds are kept under `.local/`.
2. Run `npm test` with Google Chrome installed. It starts an isolated preview and checks the desk, iPhone gestures, cross-device playback with a simulated YouTube player, all 15 projects, window controls, Mail, the PDF download, preferences and the static fallback.
3. Run `npm run preview -- --port 4322` to [review the build](http://127.0.0.1:4322/). Check the opening with and without audio. Try the desktop on an actual phone before launch.
4. Serve only the contents of `dist/` at the root of [mohamedcharfi.com](https://mohamedcharfi.com/) over HTTPS. Keep directory indexes enabled for old links and use `404.html` for missing pages. Hashed files under `/assets/` can use long-lived immutable caching. Revalidate HTML and stable filenames including the PDF. Publish new assets before the new homepage so existing tabs can finish loading modules.

The release is static. It has no API keys or server-side contact form. Mail opens the visitor’s mail app and can copy a draft. Wallpaper, icon size, Watch later and the project layout are saved locally. The same browser remembers viewing history, film progress and the desktop layout between visits. Mail drafts stay in memory. YouTube handles media playback. The website plays prerecorded audio and needs no speech service at runtime.

For matching narration in ElevenLabs, select the **Mohamed** voice clone and **Eleven v4**. Use 100% stability, 100% similarity and English as the language override. Export MP3 at 44.1 kHz and 128 kbps. The introduction, clue, unlock line and Developer Mode each use the second take. The two welcome recordings share the same opening. Keep the seek times in `journal.js` and `welcome.js` in the gap before the lines diverge.

## Where to make updates

| Change | Source |
| --- | --- |
| Homepage and metadata | [index.html](public/index.html) |
| Guest code and notebook | [notebook.js](public/rooms/studio/notebook.js), [lock.js](public/rooms/studio/lock.js), [journal.js](public/rooms/studio/journal.js), [journal.css](public/rooms/studio/journal.css), [journal-sketch.js](public/rooms/studio/journal-sketch.js), [note-ink.js](public/rooms/studio/note-ink.js) |
| iPhone, keypad and apps | [iphone.js](public/rooms/studio/iphone.js), [iphone-code.js](public/rooms/studio/iphone-code.js), [iphone-code.css](public/rooms/studio/iphone-code.css), [iphone-apps.js](public/rooms/studio/iphone-apps.js), [iphone.css](public/rooms/studio/iphone.css), [iphone-content.css](public/rooms/studio/iphone-content.css) |
| iPhone pages and app switching | [iphone-home.js](public/rooms/studio/iphone-home.js), [iphone-switcher.js](public/rooms/studio/iphone-switcher.js), [iphone-home.css](public/rooms/studio/iphone-home.css), [iphone-art.js](public/rooms/studio/iphone-art.js) |
| iPhone utilities | [iphone-native.js](public/rooms/studio/iphone-native.js), [iphone-maps.js](public/rooms/studio/iphone-maps.js), [iphone-utilities.js](public/rooms/studio/iphone-utilities.js), [iphone-actions.js](public/rooms/studio/iphone-actions.js) |
| Desktop, windows and interactions | [mac.js](public/rooms/studio/mac.js), [windows.js](public/rooms/studio/windows.js), [os.js](public/rooms/studio/os.js) |
| Projects, schools and employers | [content.js](public/four/content.js), [works.js](public/scripts/room/works.js), [catalog.js](public/rooms/studio/catalog.js) |
| Project browser and app icons | [safari.js](public/rooms/studio/safari.js), [safari-library.js](public/rooms/studio/safari-library.js), [safari-player.js](public/rooms/studio/safari-player.js), [safari.css](public/rooms/studio/safari.css), [objects.js](public/rooms/studio/objects.js), [app-icons.js](public/rooms/studio/app-icons.js) |
| 3D desk, app scenes and lighting | [studio.js](public/rooms/studio/studio.js), [renderer.js](public/rooms/studio/renderer.js), [views.js](public/rooms/studio/views.js), [environments](public/scripts/room) |
| Developer Mode and shared controls | [developer.js](public/rooms/studio/developer.js), [showcase.js](public/rooms/studio/showcase.js), [showcase.css](public/rooms/studio/showcase.css) |
| Terminal commands | [terminal.js](public/rooms/studio/terminal.js) |
| Notes and Mail | [personal-apps.js](public/rooms/studio/personal-apps.js) |
| Voice | Phones use [mobile-guide.mp3](public/rooms/studio/mobile-guide.mp3) and the timing in [mobile-welcome.js](public/rooms/studio/mobile-welcome.js). The desktop introduction and clue share `find-code.mp3`. Set `clueAt` in [journal.js](public/rooms/studio/journal.js) to the pause before the clue. [welcome.mp3](public/rooms/studio/welcome.mp3) plays from `handoff` after a spoken introduction, or from the beginning for Replay Welcome. [welcome.js](public/rooms/studio/welcome.js) holds the timing, captions and envelope. Developer Mode uses `inside.mp3`. |
| Résumé | Replace [resume.pdf](public/resume.pdf), regenerate both SVG pages in [studio](public/rooms/studio), and update page links and selectable text in [preview.js](public/rooms/studio/preview.js). The build also writes a copy at the former download URL. |
| Production files and tests | [build.mjs](scripts/build.mjs), [test-release.mjs](scripts/test-release.mjs) |

The desk, Education, Experience and Developer Mode share one WebGL 2 context. The personal projects share a second, on-demand renderer for their draggable models. The desk adjusts resolution, shadow samples and reflections after sustained slow frames. The Mac stays at full resolution and only changes layout once the camera reaches the screen.

The desk uses [temporal reprojection](public/rooms/studio/temporal.js) when it can render floating-point history. Each frame samples a different point within a pixel. The renderer uses camera motion and depth to align previous samples, then limits their influence when an edge moves or lighting changes. The interactive Mac, hit targets and mirror use the original camera projection. Reduced motion uses a single multisampled frame.

[Lusion’s Oryzo breakdown](https://blog.lusion.co/oryzo-bts-part-2-7-3d-design-and-motion-graphics) inspired the split between baked detail and live rendering. After changing the fixed desk props, start the development server on port 4321 and run `node scripts/bake-desk.mjs` with hardware acceleration in Chrome. This generates `desk-occlusion.webp` from the geometry. The bake excludes the notebook so the pencil, elastic and pages can move. Its shadow and all reflections remain dynamic.

Browsers without WebGL or with a recognized software renderer use stills from the same scenes. These preserve the interactive desktop and project catalogue. Live lighting and model inspection require accelerated WebGL. Update the stills if the scenes or entry order change. Reduced motion skips the camera approach and renders on selection changes. Without JavaScript visitors can still read a short bio and access the résumé and contact links.

## Earlier version

The [previous React portfolio](https://github.com/charfimohamed/my_portfolio/tree/a1fd83b7fc0f68bbab2fc199ad0e65ac744188e9) was adapted from [Developer Portfolio](https://github.com/hhhrrrttt222111/developer-portfolio). Its original source remains in the repository history.
