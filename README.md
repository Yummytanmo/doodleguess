# DoodleGuess

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Yummytanmo/doodleguess)

A lightweight multiplayer "You Draw, I Guess" web application built with Cloudflare Workers and Durable Objects. Players create rooms, take turns drawing words on a canvas, and guess each other's sketches in real-time. The app features a playful, kid-friendly visual style with bright colors, rounded graphics, and smooth interactions.

## Description

DoodleGuess is a fun, collaborative drawing and guessing game where players join rooms to draw prompts and guess drawings from others. It uses a single Global Durable Object to manage room states (players, rounds, strokes, scores, words, and timers) for seamless multiplayer synchronization without WebSockets—leveraging short polling for updates. The frontend delivers a visually stunning experience with responsive design, micro-interactions, and shadcn/ui components.

Key goals: Quick onboarding, delightful visuals (bright orange #FF6B35, yellow #FFD44D, blue #4AC1FF), and a complete, demoable core experience in the first phase.

## Features

- **Room Management**: Create or join rooms with custom settings (rounds, time per turn).
- **Real-Time Drawing**: Canvas-based drawing with tools for strokes, colors, sizes, undo, and clear. Strokes are uploaded incrementally and synced via polling.
- **Guessing Mechanics**: Non-drawers guess words via input; server validates and awards points.
- **Round Management**: Timed turns (default 60s), word prompts (hidden for guessers, revealed for drawers), score tracking, and automatic rotation to next drawer.
- **Visual Polish**: Kid-playful UI with gradients, animations (Framer Motion), confetti on correct guesses (optional react-confetti), and responsive layouts for mobile/desktop.
- **Lobby & HUD**: Pre-game lobby for player readiness, in-game HUD for timer, masked words, player lists, and leaderboards.
- **Persistence**: Cloudflare Durable Objects handle atomic state updates and storage for durability across sessions.
- **No WebSockets**: Efficient short polling (800-1200ms) for updates to keep costs low and avoid hotspots.

## Tech Stack

- **Frontend**: React 18, React Router 6, shadcn/ui (Tailwind v3), Framer Motion (animations), Lucide React (icons), Sonner (toasts), Zustand (state), TanStack Query (data fetching).
- **Backend**: Hono (routing), Cloudflare Workers + Durable Objects (state management & persistence).
- **Styling**: Tailwind CSS (v3-safe utilities), custom theme with playful colors and shadows.
- **Utilities**: Recharts (charts, optional), UUID (IDs), Immer (immutability).
- **Deployment**: Cloudflare Workers for serverless hosting.

## Quick Start

### Prerequisites

- Bun (Node.js alternative for faster installs/runs)
- Cloudflare account (for deployment)
- Git

### Installation

1. Clone the repository:
   ```
   git clone <repository-url>
   cd doodleguess
   ```

2. Install dependencies with Bun:
   ```
   bun install
   ```

3. Set up environment (optional for local dev; Cloudflare handles bindings):
   - Ensure `wrangler.jsonc` is configured with your account ID if needed.

## Usage

### Local Development

1. Start the development server:
   ```
   bun run dev
   ```
   The app will be available at `http://localhost:3000` (or the port specified).

2. Access key pages:
   - Home (`/`): Create or join a room.
   - Room (`/room/:id`): Enter the game lobby and start playing.

### Example Workflow

- **Create Room**: On the home page, enter a room name, nickname, rounds (e.g., 3), and time per round (e.g., 60s). Redirects to lobby.
- **Join Room**: Enter room ID and nickname.
- **Play**: In lobby, prepare and start (host only). Drawer sees word and draws; others guess. Polling syncs strokes and states.
- **Guess**: Submit guesses; correct ones end round with points and confetti.
- **End Game**: After rounds, view final scores.

API endpoints (under `/api/room/*`):
- `POST /api/room`: Create room.
- `GET /api/room/:id`: Get room state.
- `POST /api/room/:id/strokes`: Upload drawing strokes.
- `GET /api/room/:id/updates?since=seq`: Poll for updates.
- `POST /api/room/:id/guess`: Submit guess.
- `POST /api/room/:id/start`: Start game.

## Development

### Project Structure

- `src/`: React frontend (pages, components, hooks).
- `worker/`: Hono backend (routes in `userRoutes.ts`, logic in `durableObject.ts`).
- `shared/`: Shared types and mock data.
- Use shadcn/ui components from `@/components/ui/*`.
- Add routes in `worker/userRoutes.ts` and DO methods in `worker/durableObject.ts`.

### Running Tests/Linting

- Lint code:
  ```
  bun run lint
  ```
- Type generation (Cloudflare types):
  ```
  bun run cf-typegen
  ```

### Key Patterns

- **Durable Object**: Single global DO for all rooms; use storage keys like `rooms:${roomId}`.
- **State Sync**: Frontend polls DO for incremental updates; handle loading/skeletons with TanStack Query.
- **Drawing**: Use HTML Canvas for local rendering; send stroke arrays (points, color, size) to backend.
- **Visual Excellence**: Follow UI guidelines—responsive grids, hover effects, rounded cards (rounded-2xl), and animations.
- **Avoid Pitfalls**: No WebSockets; throttle stroke uploads; normalize guesses (trim/lowercase); atomic DO updates.

### Customization

- Update colors in `tailwind.config.js` (extend with #FF6B35, etc.).
- Add words to a library in DO storage.
- Extend with chat or replays in future phases.

## Deployment

Deploy to Cloudflare Workers for global, serverless hosting with Durable Objects.

1. Install Wrangler CLI (if not already):
   ```
   bun add -g wrangler
   ```

2. Authenticate:
   ```
   wrangler login
   ```

3. Build and deploy:
   ```
   bun run deploy
   ```
   This builds the frontend (`bun run build`) and deploys the Worker.

4. Access your app at `<your-worker>.<your-subdomain>.workers.dev`.

For one-click deployment:
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Yummytanmo/doodleguess)

### Post-Deployment

- Bindings are auto-configured via `wrangler.jsonc` (GlobalDurableObject only).
- Monitor via Cloudflare Dashboard (observability enabled).
- Assets (static files) are served from the Worker.

## Contributing

1. Fork the repo.
2. Create a feature branch (`git checkout -b feature/amazing-feature`).
3. Commit changes (`git commit -m 'Add amazing feature'`).
4. Push to branch (`git push origin feature/amazing-feature`).
5. Open a Pull Request.

Follow the code style (ESLint/TypeScript) and visual standards (Tailwind/shadcn).

## License

MIT License. See [LICENSE](LICENSE) for details.