# Theta — Emergency Response App (Expo + TypeScript)

Mobile client for the smart-road-accident backend
(`https://smart-road-accident-backend.vercel.app`). Monitors and manages road
accident incidents reported by ESP32 devices.

## Run it

```bash
npx expo start          # scan the QR code with Expo Go (same Wi-Fi)
```

Typecheck and lint:

```bash
npx tsc --noEmit
npx expo lint
```

## Architecture

- **Design system:** `src/theme.ts` (dark tokens, status palette, type scale,
  radii) + reusable components in `src/ui/` (Screen, Button, Card, Badge,
  ListRow, Stat, Segmented, EmptyState, headers). Icons via `@expo/vector-icons`
  (Ionicons).
- **Navigation:** Expo Router (file-based routes in `src/app/`)
  - `index` — auth gate, redirects by role
  - `login` — branded sign-in card (JWT stored in `expo-secure-store`)
  - `home` — Instructor home: greeting header, live pending banner, stat
    tiles, quick actions
  - `dashboard` — Active Emergency Command, PENDING incidents, 5 s auto-poll
  - `incidents` — all incidents with status chips (incl. RESOLVED history)
  - `accident/[id]` — detail: status stepper, notes, team assignment,
    field reports
  - `accident/[id]/location` — embedded map + "Navigate to scene"
  - `teams`, `workers` — full CRUD (instructor only), bottom-sheet modals
  - `reports` — team resolution reports (instructor only)
  - `team-portal` — TEAM home: stats, dispatches, history, sign out
  - `settings` — grouped list page: account, system, links, about, sign out
- **Auth:** `src/context/AuthContext` — session in SecureStore, axios
  interceptors attach `Authorization: Bearer …` and force logout on 401.
  `RoleGuard` blocks cross-role navigation.
- **API:** `src/services/api.ts` — typed wrappers for all `/api/...`
  endpoints, with human-readable error messages.
- **Notifications:** `src/services/notifications.ts` — local alert when a new
  PENDING incident appears during dashboard polling (server push requires an
  Expo push-token endpoint on the backend, which it doesn't expose yet).
- **Styling:** dark theme via `StyleSheet` in `src/theme.ts`.

## Role flow

- **INSTRUCTOR**: Emergency Command (auto-refresh) → acknowledge/assign
  teams → review reports → resolve. Plus Teams/Workers management and
  accident history.
- **TEAM**: sees active dispatches, opens incident details for field
  navigation, submits resolution reports, sees report history.
