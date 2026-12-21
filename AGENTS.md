# Heo Đất USDC

> Built with Arc Studio - money-powered apps in minutes

This is the **project memory** - what Arc Studio remembers about building this app. It helps future agents (or humans) understand and extend the project.

---

## What This App Does

Savings website on Arc Testnet. Users lock test USDC in "piggies" (Personal or Social) with Goal, Time or Dual locks, a cooling-off emergency withdrawal, and public share links at `/p/:id` (readable without a wallet). No yield, no investing, testnet only.

## Tech Stack

- Frontend: React 18, Vite, TypeScript, Tailwind CSS
- Web3: wagmi v2, viem v2, ConnectKit
- Contracts: Solidity 0.8.28 + Foundry. Sources in `contracts/`, unit tests in `contracts/test/*.t.sol`. Build with `bun run contracts:build` (`forge build`), test with `bun run contracts:test` (`forge test`).
- Wallet: injected (MetaMask, etc.)
- Chain: Arc Testnet (Chain ID: 5042002, imported from `viem/chains`)
- Token: USDC (6 decimals) (Address: 0x3600000000000000000000000000000000000000, Chain: Arc Testnet)
- Toasts: Sonner

## Key Files

- `src/App.tsx` - Layout and routes (`/`, `/new`, `/p/:id`)
- `src/pages/` - Home, CreatePiggy, PiggyDetail
- `src/hooks/` - contract reads (`usePiggy`, `usePiggyList`, `usePiggyHistory`, `useUsdc`) and writes (`useTx`, `usePiggyActions`)
- `src/lib/piggyVault.ts` - vault address (from `VITE_PIGGY_VAULT_ADDRESS`), enums, labels; ABI in `src/lib/piggyVaultAbi.ts` (generated from `contracts/out`)
- `contracts/PiggyVault.sol` - the vault; tests in `contracts/test/PiggyVault.*.t.sol`
- `src/components/` - UI components
- `src/config.ts` - wagmi config (chains, connectors, transports)

## Share links

- Starter apps already ship `getShareBase`, `buildShareLink` and `installShareSync` in `src/lib/share.ts`; import them instead of rewriting them.
- Keep shareable state in the URL path or query, not in the `#fragment`.
- Never put a secret (private key, claim secret, seed phrase, session token, API key) in the URL path or query, encoded or not: every in-app path and query is mirrored to the visitor's studio.arc.io address bar and browser history and reaches servers. A bearer claim secret goes only in the `#fragment` appended to the share link (`` `${await buildShareLink('/claim')}#${secret}` ``) and is read from `location.hash` on load. A link to the app's own share URL shown inside the app must be copy-only or open in a new tab with `target="_blank" rel="noopener noreferrer"`.
- Build every link a user copies or sends with `buildShareLink()` from `src/lib/share.ts`.
- Keep the `installShareSync()` call in `src/main.tsx` when editing it; it keeps the Studio address bar in step with in-app navigation.
- Navigate inside the app with relative links.

## To Run

```bash
bun install
bun run dev
```

## Deployments

- PiggyVault on Arc Testnet: `0x50aca8c2944ceb6e637b2d1b6bfac978f8f53d03` (constructor: USDC `0x3600000000000000000000000000000000000000`, minDeposit `10000` = 0.01 USDC). Address is in `.env` as `VITE_PIGGY_VAULT_ADDRESS`.

## Decisions

- Lock parameters and cooling period are immutable from creation (no setter); `closeEmpty` lets an owner discard a mistaken empty piggy.
- Deposits are blocked while an emergency request is pending.
- Time-based auto release needs a trigger transaction (anyone may call `withdraw`; funds always go to the owner).
- Share links use path routing (`BrowserRouter`) and `buildShareLink`, not hash routing.
- Cooling periods are at least 24 hours, so they are covered by contract tests, not live preview tests.
