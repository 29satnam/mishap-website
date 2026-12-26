# Mishap website

The site of the game Mishap: <https://mishap.silverseahog.com/>

Questions and problems with the game go under [Issues](https://github.com/29satnam/mishap-website/issues/new/choose).

## Working on it

Needs Node 20 or later, and no packages.

    node build.mjs     # makes dist/
    npm test           # links, titles, the App Store reader, and that the little room can be finished
    npm run serve      # http://localhost:8123

The address is a subdomain at Dynadot: a CNAME record `mishap` that points to `29satnam.github.io`. The name is also set in this repo under Settings, Pages.

- `site.config.json`: the address, the App Store id, an email address for players and profile links. Empty ones aren't shown
- `src/content.mjs`, `src/privacy.mjs`: the words
- `static/js/room.js`: the rules of the little room. `demo.js` draws it
- `data/`: written by `tools/fetch-appstore.mjs`. Don't edit it by hand

Every push to `main` publishes the site. It is also built every six hours, when it reads the version and notes from Apple's public lookup. Until the game is on the App Store it says "Coming soon"; after that the button, the banner and What's New appear by themselves. GitHub pauses scheduled runs after 60 days without a commit: start the workflow by hand once and it goes on.

## Using it

The fonts are under the SIL Open Font License (`static/fonts`). The game's name, art, sounds and words are not free to reuse, apart from the pictures on the Creators page when you write or talk about the game.
