# Signing in

Moved out of CLAUDE.md on 2026-12-12, word for word. Each section keeps its date
and Zoe's words; within a section, later notes override earlier ones, and
"history" means it no longer holds. CLAUDE.md keeps the one line summary.

## Signing in is three doors now (2026-09-22)

Email and password, **Continue with Apple**, **Continue with Google**. Apple and
Google are a package and not a menu: App Store **4.8** requires a privacy-
preserving option alongside any third-party sign-in, Sign in with Apple is it,
so Google may not ship without Apple and neither may go out alone.

**Apple is native, Google is a browser sheet**
(`ios/App/App/TriaAuthPlugin.swift`). Apple because the web flow asks for an
Apple ID password on a device already signed in to one, and because the native
credential is the ONLY place Apple ever says the person's name. Google because
Supabase is the OAuth client and not this app, so an SDK would buy nothing.

**A provider sign-in makes no profile row**, and that is the whole design. Tria's
identity is an `@handle` and neither provider has one, so `handle_new_user`
returns early with no username in the metadata and the app lands in a THIRD
STATE: an auth session with nobody behind it (`Store.pendingProfile()`,
`renderClaimHandle`, `claim_profile` in `supabase/oauth-signin.sql`). Do not mint
a provisional handle — the reasoning is at the top of that file. Note the trap
`usersFresh` guards: a failed `users` read looks exactly like a missing profile,
and getting it wrong meets a reader of two years with *pick a username*.

**The migration is run; the dashboard half is not.** `supabase/OAUTH-SETUP.md`
is what is left: Google Cloud, three Apple registrations, the redirect allow
list. This is the rare backend gap that is NOT silent, and every remaining
misconfiguration says the same thing, "That way in isn't switched on yet."
