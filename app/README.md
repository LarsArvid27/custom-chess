# Kingbreak phone apps

The iPhone and Android apps are the game in `../public`, packed with [Capacitor](https://capacitorjs.com) 9.
App ID on both stores: `app.kingbreak.game`.

| Folder | What |
|---|---|
| `src/native.js` | What only the apps do: Google and Apple sign-in, sharing, links, the back button, where the chess engine comes from |
| `src/pay.js`, `src/store-keys.js` | Buying coins and Pro with the App Store and Google Play, through RevenueCat. No key in `store-keys.js` = the shop says "Soon" |
| `scripts/build-www.mjs` | Copies the game into the app (`node scripts/build-www.mjs ios` or `android`) |
| `ios/`, `android/` | The app projects |
| `art/` | App icons, big size |
| `test/` | The automatic test that opens the apps on virtual phones |

The game code asks for `window.KBNative` (in `index.html`: `NAT`). It only exists inside the apps.

**Every change to the game needs a new app version in the stores**, because the apps carry their own copy of the game.
Raise `versionName` in `android/app/build.gradle` and `MARKETING_VERSION` in the iPhone project.

GitHub builds and tests both apps when this folder changes: Actions > Phone apps.

The chess engine (Fairy-Stockfish, GPL-3) is inside the Android app. The iPhone app loads it from kingbreak.app,
because the App Store's terms do not fit the GPL.
