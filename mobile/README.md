# Find Your Sticky Note - Mobile

This directory contains the Expo React Native client for **Find Your Sticky Note**. It mirrors the existing Next.js visual language and feature flow on Android and iOS while using the deployed Next.js application as its API.

## Technology

- Expo SDK 57 and React Native 0.86
- Expo Router
- MapLibre React Native with MapTiler styles
- Expo Location for foreground GPS tracking
- Expo SecureStore for the JWT session
- Expo Clipboard and Haptics
- Lucide React Native icons

MapLibre contains custom native code and cannot run in Expo Go. Use an Expo development build.

## Configure

Install dependencies:

```powershell
npm.cmd install
```

Create the mobile environment file:

```powershell
Copy-Item .env.example .env
```

Set:

```dotenv
EXPO_PUBLIC_API_URL=https://your-nextjs-project.vercel.app
EXPO_PUBLIC_MAPTILER_API_KEY=your_maptiler_key
EXPO_PUBLIC_MAPTILER_STYLE=streets-v2
```

`EXPO_PUBLIC_API_URL` is the origin only; do not add `/api`. Every mobile request is built from this value, so changing it switches the complete app to another deployed Next.js backend without changing source code. The mobile app never connects directly to MongoDB.

There is intentionally no LAN or `localhost` fallback. If the variable is absent, the app displays a configuration error instead of silently contacting the wrong backend.

## EAS environment setup

Create the public values for each EAS environment that you use:

```powershell
eas env:create --name EXPO_PUBLIC_API_URL --value https://your-nextjs-project.vercel.app --environment production --visibility plaintext
eas env:create --name EXPO_PUBLIC_MAPTILER_API_KEY --value your_maptiler_key --environment production --visibility plaintext
eas env:create --name EXPO_PUBLIC_MAPTILER_STYLE --value streets-v2 --environment production --visibility plaintext
```

The included `eas.json` maps development, preview, and production build profiles to matching EAS environments. Use `eas env:update` to change the backend URL later. `EXPO_PUBLIC_` values are part of the application bundle and are readable by users, so never put MongoDB credentials or JWT secrets in them.

After changing the URL, create a new build or publish an EAS Update:

```powershell
eas update --channel production --environment production --message "Update API endpoint"
```

## Development build

Install the EAS CLI and sign in:

```powershell
npm.cmd install --global eas-cli
eas login
```

Link the app to your Expo project once, then build:

```powershell
eas init
eas build --profile development --platform android
```

Install the resulting build on the device, then start Metro:

```powershell
npm.cmd run start
```

For a local Android Studio build:

```powershell
npx.cmd expo run:android
```

iOS native builds require macOS locally, or EAS Build can build them remotely.

## Checks

```powershell
npx.cmd tsc --noEmit
npm.cmd run lint
npx.cmd expo config --type public
```

## Authentication

The web frontend continues to use its HTTP-only cookie. The mobile client requests a JWT from the same login/register routes with `X-Client-Platform: mobile`, stores it in SecureStore, and sends it as `Authorization: Bearer <token>`.

Never commit `.env` or a real API key.
