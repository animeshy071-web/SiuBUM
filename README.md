# siuBum

Gym + nutrition + college tracker. Built with React + Vite, packaged for Android with Capacitor.

## Download (Android)

**[⬇ Download the latest APK](https://github.com/animeshy071-web/SiuBUM/releases/latest/download/siuBum.apk)**

1. Open the link on your Android phone and download `siuBum.apk`.
2. Open the file. If Android asks, allow **Install unknown apps** for your browser or file manager.
3. Open siuBum → **Body** tab → **Phone se count karo** → allow *Physical activity*.

All releases: [Releases page](https://github.com/animeshy071-web/SiuBUM/releases)

## Features

- **Food:** calories + protein, type what you ate ("4 egg, 3 roti, 50g soya"), 27 Indian home foods
- **Body:** all-day step counter (phone's hardware sensor, works with the app closed), weight/waist trend, sleep, streaks
- **Workout:** muscle map, exercise queue, sets/reps/weight, rest timer, performance history
- **Routine & College:** calendar tasks, lectures

All data stays on your phone (localStorage). No account, no server.

## Develop

```bash
npm install
npm run dev            # web version at localhost:5173
```

Android build (needs Node 24, JDK 21, Android SDK):

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

Every push to `main` or `glow-up` builds the APK on GitHub Actions and publishes it as a new release.
