# Heo Đất USDC

Heo Đất USDC is a savings website on Arc Testnet where you lock test USDC behind your own rules, alone or with friends. You can open a personal piggy bank or a community piggy bank that others fill through a shared link. Everything uses test USDC: no real money, no interest, no investing.

Built with [Arc Studio](https://studio.arc.io)

## What you can do

- Create a personal piggy bank or a community piggy bank.
- Lock it by goal amount, by date, or by both.
- Choose a cooling-off period (24 hours, 72 hours, 7 days or 30 days) for emergency withdrawals.
- Receive your money manually or automatically once the lock conditions are met.
- Share a public link: anyone can see balance, progress, lock rules, contributors and history without a wallet. A wallet is only needed to contribute.

## Tech stack

- React 18, Vite, TypeScript, Tailwind CSS
- wagmi, viem, ConnectKit, React Router
- Solidity (Foundry) smart contract on Arc Testnet

## Development

Prerequisites: [Bun](https://bun.sh) and [Foundry](https://book.getfoundry.sh) (only for the contract).

```bash
bun install
bun run dev
```

Other commands:

```bash
bun run check            # lint and typecheck
bun run contracts:build  # compile the contract
bun run contracts:test   # run the contract tests
```

### Environment variables

- `VITE_PIGGY_VAULT_ADDRESS`: address of the deployed piggy bank contract on Arc Testnet (public value).
- `RPC_PROXY_BASE_URL`, `RPC_PROXY_TOKEN`, `RPC_PROXY_CHAINS`: provisioned by Arc Studio for RPC access. Optional outside Arc Studio.
