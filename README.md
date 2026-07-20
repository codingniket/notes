# Find Your Sticky Note

Find Your Sticky Note is a mobile-first location-based notes application. People can keep private notes on their own map or create a group and share a permanent six-digit code so other members can discover and comment on notes tied to real places.

The frontend and API run together in one Next.js application. MongoDB is the only datastore.

## What the project does

- Registers and signs in users with an HTTP-only JWT session cookie.
- Creates private groups with permanent six-digit joining codes.
- Lets an existing user join a group by entering its code.
- Provides an Explore map whose notes are visible only to their author.
- Provides group maps whose notes and comments are visible only to members.
- Starts the map from the browser's current location and follows physical movement.
- Supports map taps and a directional joystick that moves five metres per press.
- Pauses camera-follow during manual panning and provides a return-to-location control.
- Displays and saves coordinates consistently at six decimal places.
- Groups notes that share the same six-decimal coordinates under one marker.
- Synchronizes map markers every five seconds so notes from other members appear without a reload.
- Detects when the active position enters a note's configured radius.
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

### 4. Configure authentication

Generate a JWT secret containing at least 32 characters:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Copy the result into `JWT_SECRET` in `.env.local`. Do not use a short number or commit the generated value.

### 5. Configure MongoDB

For MongoDB Atlas:

1. Create a project and database cluster.
2. Create a database user under **Database Access**.
3. Add your current IP address under **Network Access**.
4. Select **Connect > Drivers** and copy the Node.js connection string.
5. Replace its username, password, and database name, then store it as `MONGODB_URI` in `.env.local`.

Mongoose creates the collections when the application first writes data. You do not need to create them manually. URL-encode any special characters in the database password.

For a local MongoDB server, the default example is:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/find_your_sticky_note
```

### 6. Configure MapTiler

Create a MapTiler API key and store it in `.env.local`:

```dotenv
NEXT_PUBLIC_MAPTILER_API_KEY=your_key_here
NEXT_PUBLIC_MAPTILER_STYLE=streets-v2
```

### 7. Review map settings

```dotenv
MAP_INITIAL_ZOOM=15
MAP_JOYSTICK_STEP_METERS=5
NOTE_ARRIVAL_RADIUS_METERS=80
```

The browser's GPS accuracy determines real-world accuracy. Six decimal coordinate storage does not make a phone sensor more precise.

### 8. Start development

```powershell
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000), sign in, and allow browser location access. If port 3000 is occupied, Next.js may select another local port; Vercel manages its own runtime port.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm.cmd run dev` | Start the development server |
| `npm.cmd run typecheck` | Check TypeScript without emitting files |
| `npm.cmd run lint` | Run the configured Next.js ESLint checks |
| `npm.cmd run build` | Create an optimized production build |
| `npm.cmd run start` | Run the completed production build locally |
| `npm.cmd run format` | Format supported project files with Prettier |

## Live map behavior

The map uses foreground browser geolocation. Physical movement updates the active marker and followed camera. Map taps and joystick presses can offset that same marker for note placement; **My location** clears the offset and resumes following the latest GPS position. Manual map dragging pauses only the camera-follow behavior.

Group and Explore markers poll for uncached updates every five seconds while the page is visible. Polling pauses in hidden tabs and refreshes immediately when the page becomes visible or focused again. WebSockets and background location tracking are not used.

## Deploy to Vercel

1. Push the source files to a Git repository without ignored local files.
2. Import the repository into Vercel as a Next.js project.
3. Add the required values from `.env.example` in Vercel's environment settings.
4. Ensure MongoDB Atlas network access permits the deployment securely.
5. Deploy and test authentication, location permission, maps, group joining, cross-user note synchronization, arrivals, and comments.

Never upload `.env.local`, `node_modules`, or `.next`.
