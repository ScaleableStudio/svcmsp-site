# Changes

## 2026-12-30 — Clean page addresses for search

- Google reported "Page with redirect": the sitemap, canonical tags and menu named `/services.html`, while the host answers at `/services` and redirects the other form. Google was being given addresses it cannot keep.
- `build.js` now writes the clean form everywhere (sitemap, canonical, menus, links with #sections). Page files keep their names; no wording or design changed.
- New `tools/check-addresses.js` (add `--live` after release) fails when the sitemap, canonicals and links disagree. The local server and interaction checks understand the clean form.
- Checks: 8 pages and 180 internal links agree; `check.js` and `check-interactions.js` (233) pass; the old and new builds differ only in addresses and the security.txt expiry date.

## 2026-12-21 — "We sell outcomes" copy (draft, awaiting Ken's OK)

- Ken asked for the site to take the stance "We sell outcomes". Home hero, intro, note, step text and the closing band now lead with results the service delivers (each traced to SCOPE-01 / the service levels), with the stance stated in the lede and the intro heading ("We sell outcomes, not tickets.").
- The "everything" note becomes "What \"outcome\" means here": a result we take responsibility for, scoped and never unlimited, with no promise that nothing goes wrong.
- The homepage package grid is removed; Services shows six levels of care (Basics added per PRICE-01) with outcome-phrased lines and no prices. Executive no longer claims "up to ten hours a month" (SCOPE-01: 2 migration hours plus optional blocks).
- Services families gain a one-line outcome each; contact hero lede and meta descriptions updated. `build.js`: intro cards accept `cols`; CTA band line reworded. Ken's bio and the discovery form are unchanged.

## 2026-12-19 — Image URLs bypass stale caches

- After PR 16 the new door picture was deployed (same bytes on main and in both deploy jobs) but Ken still saw the old one at `/img/door-480.webp`: the file name had not changed, so browsers and the CDN kept their cached copy. The key showed at once because its video files had new names.
- `build.js` now adds a short content hash to every image URL it writes (`img/door-480.webp?v=991accaed4`, also srcset, video poster/sources and og:image), so any replaced picture is fetched fresh. File names are unchanged.

## 2026-12-19 — Animated key and new doorway picture

- Ken asked to replace the guardian image with his animated key (svcmsp-key.gif) and the door image with his new archway picture (door.jpeg).
- Key: the 3.8 MB GIF ships as a muted, looping 640 x 360 video (`guardian-640.webm` 124 KB, `guardian-640.mp4` 142 KB) with still WebP frames (`guardian-480/640.webp`) as poster, no-JS view and fallback. `client.js` plays it only while it is on screen and never on its own when the visitor asks for reduced motion; a "Pause animation" button stops it (WCAG 2.2.2). Made by the new `tools/make-animation.js`. Appears on the home page, the security page header and the artwork gallery.
- Door: `door-480/800.webp` from the supplied 1,024 x 1,024 picture, made by the new `tools/make-still.js`. Alt texts and gallery captions now describe the new pictures. `tools/make-images.js` skips both.
- Checks: `check.js` and `check-interactions.js` pass (home page 448 KB at 1440 px, under the 1.5 MB budget).
## 2026-12-19 — Discovery consultation form

- Ken approved the design and all five recommendations ("go, approved"). /contact is now six short steps and a review: who we would serve, where you are today, what to take care of, the kind of care, timing, and how to reach you. A "Your brief" panel beside it fills in as visitors answer (hidden on narrow screens; the review step does the same job).
- The questions live in `site.json` (form `discovery`); `build.js` renders them and `client.js` moves between steps. Required: who, domain and website today, at least one need, care style, name, email, consent. No prices or level names on the page.
- `/api/enquiry` is unchanged (Phase A): the form still sends name, email, organization, type, consent and website, and `message` now carries every discovery answer plus the visitor's own note (capped at 1,500 characters; the whole message stays under 4,000).
- Privacy policy: "What we collect" names the guided answers, contact preference and optional phone; effective date 19 December 2026.
- Checks: new `tools/fill-discovery.js` walks the steps for `check.js`, `check-interactions.js` (now also branch, required-step and back checks) and `check-enquiry.js` (now also checks the composed message).

## 2026-12-19 — Primary domain sovereignvanguardcmsp.com

- `site.json` `host` is now `sovereignvanguardcmsp.com` (PR #11, Ken's go). Canonical links, sitemap, robots.txt, security.txt and CNAME follow it.
- New `functions/_middleware.js`: the Cloudflare Pages copy answers any request on the old address `svcmsp.scalablestudio.online` with a 301 to the same path on the .com. Keep its `PRIMARY` in step with `host`.
- .org, .online and www are forwarded by Cloudflare redirect rules on those zones, not by this repository.

## 2026-12-04 — Lion crest replaces the placeholder mark (#10)

- The header, footer and call-to-action now show the SV crest (concept, SV PR #36) instead of the placeholder keystone mark. Favicons are new: SVG, a 32 px PNG and a 180 px Apple touch icon.
- `site.json` `logo.variant` is `restrained` (no laurels, because laurels do not read at header size). Set it to `heritage` and run `node tools/import-logo.js` to switch.
- `tools/import-logo.js` copies only the crest geometry and the favicons from the private brand masters (no fonts, no text) into `assets/logo/`.
- Checks: `tools/check.js` passes on all pages at every width; `tools/check-interactions.js` passes 229 checks.

## 2026-12-04 — #19 closed; go-live gates (#23)

- **#19 done:** endpoint deployed on Liberty; one real request reached dev@ (Ken confirmed arrival). Ken approved the drafted form wording, so `production.needsReview` is empty.
- **Analytics (#22):** `site.json` `analytics.token` (Cloudflare Web Analytics, cookieless; the site token is public by design). The beacon loads only in a live build, never in the concept or `--live-test`.
- **Go-live content (Ken's decisions, 2026-12-04):**
  - reply time "one business day";
  - final privacy, terms and accessibility text from the 11-24 drafts: no address published, 24-month retention, no governing-law state named;
  - the security practices presented as what each agreement commits us to;
  - legal entity "Scalable Studio System LLC" (Brand Standards V4.4) in the footer, About and legal page;
  - launch on svcmsp.scalablestudio.online, with the domain later.
  
  Live wording sits in `production` blocks on pages and sections. A live build also scans its rendered pages and refuses any preview wording that is left.
- **Live build now refuses, in this order, until:** `liveApproval` is recorded; no form text holds a bracketed placeholder (the #18 reply time); no section still carries a `draft` note (security.html controls list, legal.html until #18 review); `analytics.token` is set. Each gate was tested in a throwaway copy; with all four satisfied the build has analytics, canonical links, sitemap, open robots, no banner and the live form.

## 2026-12-04 — #19 enquiry route (Ken: "approved")

- **Route:** a live build's form posts to `https://forms.scalablestudio.ai/api/enquiry` (`site.json` `enquiry.endpoint`), which emails the request to dev@scalablestudio.online (Ken's #19 decision, 2026-11-24). The endpoint lives in Scriptorium (`Projects/ScalableStudio/revamp-online/deploy`, Liberty `ss-forms.service`) and accepts only this site's addresses.
- **Concept preview unchanged:** while `concept` is true the form still sends nothing (same notice, same checks).
- **Live build gates:** besides `liveApproval`, a live build now refuses while `production.needsReview` lists wording for Ann (drafted: section heading, button, sending/failure lines, no-JavaScript line, first next step) or any text still holds a `[placeholder]` (the reply time from #18).
- **Test without publishing:** `node build.js --live-test` writes the live pages to `.live-test/` (git-ignored, noindex); `node tools/check-enquiry.js` drives that form under the real site address: payload, thank-you, refusal, network failure, axe. `--send` adds one real request to dev@.
- **Spam:** a hidden trap field; the endpoint also limits each visitor to five messages an hour.

## 2026-12-03 — #20 production build, as a concept preview (Ken: "yes")

- **Hero (#13):** the approved prism-arch picture, from the private repo's 64K master crops (`hero-prism.png` 16:9, `hero-prism-mobile.png` 4:5); new alt text; a visible "Concept art." label on the home hero. `tools/make-images.js --only hero,hero-m` remade only those two sets.
- **Copy (#16, #17, Ken-approved 2026-11-24):** homepage copy with tagline "Technology stewardship, personally delivered."; five packages (Essential, Executive, Sovereign, Vanguard, Reserve) with no prices; professional-service firms added; Discover step, "How requests work", "How we use AI" and "This website"; security heading "Protection, described honestly."; service families final (no "(proposed)").
- **Operator (#9):** "A brand of Scalable Studio LLC" in the footer and on About.
- **Fonts (#11):** Cormorant Garamond and Manrope self-hosted from `assets/fonts/` with their OFL texts; no Google Fonts request. Privacy draft updated to say so.
- **Checks:** `tools/check.js` and `tools/check-interactions.js` now load the site over a loopback server (`tools/serve-site.js`), since self-hosted fonts cannot load from file:// URLs. Both pass: every page at 1440/768/390/320 with no overflow, failed requests, console errors or axe WCAG 2.2 AA violations; 239 interaction, reflow and link checks.
- **Still concept:** banner, noindex, robots disallow, `liveApproval:null`, the non-sending form (approved production wording kept unused in `site.json` until #19), legal drafts until #18, analytics only at go-live.

## 2026-11-13 — Shared planning context

Added AGENTS.md and a CLAUDE.md import pointing both assistants to the private current brand/business guidance and Ken's five-tier planning decision. Pricing/scope remain unconfirmed. This is an instruction/documentation update; website design and customer-facing copy are unchanged.

## 2026-11-13 — Cinematic v3 concept deployment

Ken requested 64K re-renders and concept-preview deployment. Refreshed all responsive graphics and added an artwork-review gallery. Eight native masters remain in the private source repository; only optimized derivatives ship here. Preserved the placeholder mark, scope/form safeguards and concept/noindex status. This is not production go-live approval.

## 2026-11-13 — Mary review

Refined the held concept's mobile hero, concierge explanation and audience routes. Fixed 320px header reflow, progressive navigation, Escape/focus behavior and the no-JavaScript form submission gap. Disclosed the local form demonstration before entry, improved validation recovery and blocked live builds until a real enquiry route is implemented. Added configurable QA widths/budget, interaction/privacy regressions and a dated verification summary.

Kept on a review branch so Peter-Simon's held eight-page concept does not replace the public placeholder before review. Concept mode, original artwork and the existing production approval gate remain in place.
