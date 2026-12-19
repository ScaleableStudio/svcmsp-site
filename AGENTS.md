# Sovereign Vanguard website: shared context

Mary and Peter-Simon share this repository. Ken decides direction and approvals; Peter is the Liberty agent, not Peter-Simon.

- This is the **public website repository**. Keep original business-plan attachments, illustrated price schedules and internal architecture in the private sibling `Sovereign-Vanguard-Concierge-MSP` repository.
- Before a brand/offer revision, read that private project's `AGENTS.md`, `planning/brand-guidance-2026-11-13.md`, `planning/business-planning-2026-11-13.md` and `planning/offer-direction.json`.
- Six levels since 2026-12-10 (Essential, Basics, Executive, Sovereign, Vanguard, Reserve); prices, scope and audience are decided in the private repo (PRICE-01, SCOPE-01, MARKET-01) but stay **unpublished**: the site quotes per job.
- New lion-crest/alpine/technology references guide future exploration. They have not yet replaced the published Lit Keystone concept; final identity and clearance remain separate.
- The current cinematic v3 preview is deployed at https://sovereignvanguardcmsp.com/ (primary since 2026-12-19; `functions/_middleware.js` 301s the old svcmsp.scalablestudio.online address there) with `/artwork.html`. Eight native vector-derived 64K masters remain private; only small responsive derivatives ship here. Unreal Engine was not used.
- **The site is LIVE** since Ken's go-live on 2026-12-04 (`concept:false`, `liveApproval` in site.json; the enquiry form sends to forms.scalablestudio.ai). Security headers and security.txt come from `site.json` `security` (baseline WEB-02 / OPS-04, Ken 2026-12-10): build.js writes `site/_headers` (served by the Cloudflare Pages copy) and `site/.well-known/security.txt`.
- Build with `node build.js`; check with `node tools/check.js` and `node tools/check-interactions.js`. Settings are in `site.json` and `qa.json`. The static build requires only Node; local QA uses Scriptorium's existing web-tools.
- Pushes to `main` automatically publish through GitHub Pages, including documentation-only pushes. Do not treat a source-document update as permission to redesign or change service promises.
- Pull first, commit your own explicit paths, preserve others' work and verify the relevant checks. No DNS, registrar, domain purchases or Discord messages are implied.
