<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# Project rules

- Pure scoring/pricing rules live in `src/lib/ldks.ts` and are covered by `src/test/ldks-rules.test.ts`; keep UI free of formula logic so rules stay testable.
- GC balances are derived (saldo_awal + sum of signed `transaksi.jumlah`); all GC writes go through security-definer SQL functions (`buat_belanja`, `beri_reward`, `batalkan_transaksi`) so prices and balance checks are enforced server-side.
- Panitia sign in with a username mapped to a synthetic email (`usernameToEmail`); public signup is disabled and accounts are created only by server functions (activation code secret or admin temp password).
- Access is gated by a linked `panitia` row (`is_panitia()`), admin by `user_roles`; never trust client flags.
- All app pages live under `src/routes/_authenticated/` (client-only, `ssr: false`) and read data with the browser client + TanStack Query; realtime invalidation is in `useLiveUpdates`.
