// Keep this the same as docs/release/PRIVACY.html in the game's repo.
export const privacy = ({ day, contact }) => `<h1>Privacy policy</h1>
<p class="small">Last changed: ${day}</p>
<p class="lead">We collect nothing unless you agree to send a crash report. Mishap has no accounts, no ads, no analytics and no servers of its own.</p>
<h2>What stays on your device</h2>
<p>Your progress, settings, Sparks, coins, shields and outfits are saved on your device. Deleting the game deletes them.</p>
<h2>Services the game uses</h2>
<ul class="plain">
<li><b>iCloud</b> (Apple devices): if you’re signed in, your progress and what you own are copied to your own iCloud so your other devices can use them. We can’t see it.</li>
<li><b>Device backup</b> (Android): your progress may be part of the backup Google makes of your phone. We can’t see it.</li>
<li><b>Game Center or Play Games:</b> if you’re signed in, your scores and achievements are sent to Apple or Google and shown on leaderboards under your player name. Their privacy policies apply.</li>
<li><b>App Store or Google Play purchases:</b> Apple or Google handles payment. We never see your name or card. We only learn which item was bought.</li>
<li><b>Google Firebase Crashlytics:</b> if the game crashes and you agree, a report with the place in the game, the kind of device, the system version and a random number for this installation is sent to Google, which stores it for us for 90 days. It doesn’t say who you are. Settings, Crash reports turns this on and off.</li>
</ul>
<h2>Recording, sharing and going live</h2>
<p>Recording only starts when you press Record or Go live. The recording is made by your own device and holds the game’s picture and sound. The microphone is off, unless you switch it on yourself in the system’s Go live window. The camera is never used. Clips stay on your device: we never receive them. If you share a clip or go live, it goes to the app you chose, and that app’s privacy policy applies.</p>
<h2>Film of your fails</h2>
<p>If you say yes before your first game, the game remembers your moves in the last game and makes a short film of its best fails, or a clip of the last one when you press Share this fail. The game draws these itself: it doesn’t record your screen, your microphone or your camera. The moves and the film stay on your device, the next game replaces them, and a small red dot shows while this is on. Settings, Film my fails turns it off and deletes both. If you share the film, it goes to the app you chose, and that app’s privacy policy applies.</p>
<h2>This website</h2>
<p>There are no cookies, no analytics and no advertising here. The site is hosted by GitHub Pages, and GitHub may keep technical logs, such as IP addresses, to run and protect its service. See <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub’s privacy statement</a>.</p>
<h2>Children</h2>
<p>We don’t collect personal information from anyone, including children.</p>
<h2>Questions</h2>
<p>${contact}</p>`;
