# OB Console Plan

ဤ plan သည် OB admin console ကို production-minded frontend အဖြစ် တည်ဆောက်ရန်အတွက်ဖြစ်သည်။

## Package Strategy

လက်ရှိရှိပြီးသား package များကိုအရင်ဆုံးသုံးမည်။

- `@tanstack/react-router` - file-based routing, route-level layout
- `@tanstack/react-query` - server state, caching, mutations, realtime invalidation
- `lucide-react` - admin UI icons
- `tailwindcss` - layout and design tokens
- `class-variance-authority`, `tailwind-merge`, `clsx` - reusable UI variants

Realtime အတွက် package အသစ်မထည့်သေးပါ။

- Backend: Hono SSE stream
- Frontend: native `EventSource`
- Cache update: TanStack Query `invalidateQueries`

နောက်တစ်ဆင့် form များများလာလျှင် `@tanstack/react-form` ထည့်ရန်စဉ်းစားမည်။ Toast/notification လိုလာလျှင် `sonner` ထည့်နိုင်သည်။

## Folder Structure

```txt
console/src/
├── app/
│   ├── layouts/              # App shell and route layouts
│   ├── providers.tsx         # Query/router/realtime providers
│   ├── query-client.ts       # TanStack Query defaults
│   └── router.tsx            # TanStack Router instance
├── components/
│   └── ui/                   # Reusable primitive components
├── entities/
│   └── operations/           # Draw, bet, ledger, audit domain API/types
├── features/
│   └── dashboard/            # Dashboard screen and feature logic
├── routes/                   # TanStack file routes only
└── shared/
    ├── api/                  # HTTP client, query keys, config
    └── realtime/             # SSE event stream integration
```

## Milestones

1. Foundation
   - API client with typed success/error handling
   - Query keys
   - Admin layout shell
   - SSE event stream hook

2. Dashboard MVP
   - Open/recent draws
   - Recent bets
   - Recent ledger entries
   - Recent audit logs
   - Connection status

3. Operational Screens
   - Draw management
   - Bet entry/cancel
   - Wallet adjustment
   - Audit viewer
   - Profile management

4. Hardening
   - Better Auth login screen
   - Mutation confirmations
   - Pagination and filters
   - Optimistic/refetch behavior
   - Empty/loading/error states

## Realtime Design

Server က `/admin/events` SSE endpoint ပေးမည်။ Admin data ပြောင်းသည့် audit event တစ်ခုရေးပြီးတိုင်း event တစ်ခုထုတ်မည်။

Frontend က `EventSource` ဖြင့် connect လုပ်ပြီး event ထဲပါသော changed resources များအလိုက် query keys ကို invalidate လုပ်မည်။

ဤပုံစံသည် WebSocket ထက်ပိုရိုးရှင်းပြီး current use case ဖြစ်သော admin dashboard refresh အတွက်လုံလောက်သည်။
