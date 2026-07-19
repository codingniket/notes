# Find Your Sticky Note

Find Your Sticky Note is a mobile-first location-based notes application. People can keep private notes on their own map or create a group and share a permanent six-digit code so other members can discover and comment on notes tied to real places.

The frontend and API run together in one Next.js application. MongoDB is the only datastore.

## What the project does

- Registers and signs in users with an HTTP-only JWT session cookie.
- Creates private groups with permanent six-digit joining codes.
- Lets an existing user join a group by entering its code.
- Provides an Explore map whose notes are visible only to their author.
- Provides group maps whose notes and comments are visible only to members.
- Starts the map from the browser's current location instead of a hardcoded city.
- Supports map taps and a directional joystick for choosing a note position.
- Groups notes that share the exact same coordinates under one marker.
- Detects when the live or selected position enters a note's configured radius.
- Plays an arrival pop and offers **Not now** or **Open notes**.
- Displays a note as one immutable post with a flat, newest-first comment list.
- Allows profile renaming and session logout.

Group chat, voting, nested replies, editing, and deleting notes are not part of the application.

## Tech stack

| Area | Technology |
| --- | --- |
| Application | Next.js App Router, React, TypeScript |
| API | Next.js Route Handlers |
| Database | MongoDB with Mongoose |
| Authentication | `jose` JWTs, HTTP-only cookies, bcrypt |
| Validation | Zod |
| Maps | MapTiler vector styles, MapLibre GL, react-map-gl |
| UI | Tailwind CSS, owned shadcn-style Radix primitives |
| Icons | Lucide React |
| Quality | ESLint, Prettier, TypeScript |

## Requirements

Install or create the following before starting:

- Node.js 20 LTS or newer.
- npm.
- A MongoDB Atlas cluster or a local MongoDB server.
- A MapTiler API key.
- Browser location permission for map usage.

## Local setup

### 1. Get the project

```powershell
git clone <your-repository-url>
cd notes-app
```

If the project is already on your computer, open a terminal in its root directory.

### 2. Install dependencies

```powershell
npm.cmd install
```

On macOS or Linux, `npm install` works normally. `npm.cmd` avoids PowerShell execution-policy errors on Windows.

### 3. Create the local environment file

```powershell
Copy-Item .env.example .env.local
```

Never commit `.env.local`.

The included `.gitignore` excludes dependencies, build output, secrets, logs, coverage, editor metadata, operating-system files, TypeScript caches, Vercel local metadata, and local agent tooling.
