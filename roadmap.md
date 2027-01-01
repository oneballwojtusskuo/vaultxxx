# Clean product links
- [x] Assign stable, unique title-based addresses to existing and future products.
- [x] Preserve legacy links, affiliate tracking and product access; update sharing and SEO.
- [x] Test clean links, redirects, sharing and sitemap.

# Professional creator entry experience
- [x] Redesign homepage and shared visual treatment without artificial imagery or invented claims.
- [x] Add clear selling and browsing paths, real free guide and concise selling steps.
- [x] Verify mobile and desktop browsing, guide access and signup navigation.

# First 30 creators launch offer
- [x] Award one permanent numbered place per creator after their first approved product, capped at 30.
- [x] Show a truthful live counter, concise launch-offer copy and highlighted creators on the homepage.
- [x] Add clear offer terms and verify awarding, capacity and mobile/desktop presentation.

# Simpler registration
- [x] Put Google sign-up above the e-mail form.
- [x] Reduce e-mail registration to e-mail, one visible-password field and one combined consent.
- [x] Verify desktop/mobile registration and its authentication request.

# Concise operator presentation
- [x] Remove the operator details block from the shared footer, retaining legal links and contact.
- [x] Remove REGON and repeated operator definitions; retain name, address, NIP and contact in legal documents.
- [x] Verify the footer and legal documents on desktop and mobile.

# Digital-content legal documentation
- [x] Correct the terms, privacy policy and help for digital-file delivery without physical-goods DAC7 reporting claims.
- [x] Verify the updated public documents; leave tax monitoring, payments and stored data unchanged.

# Current legal bases and consistent dates
- [x] Align document dates with the confirmed launch and separately identify the revision date.
- [x] Update PKE, consumer-redress references and privacy disclosures to match installed tools and analytics settings.
- [x] Verify public documents and date rules without changing payments or data collection.

# Security audit
- [x] Check live RLS, grants, private storage and authenticated file access.
- [x] Harden exposed product columns, order writes and Stripe event verification; test rejected requests (HTTP 400) and complete authenticated sandbox checkout/download verification.
- [x] Review completed deep scan; fix exchange authorization, guest identity exposure, scan paths and Stripe return origins.

# Authenticated purchase and download audit
- [x] Verify authenticated sandbox card checkout, downloaded PDF (540538 bytes), purchase in dashboard, signed-out denial and forged webhook HTTP 400.
- [x] Fix payment transport, guest identity verification and stale download authorization.
- [x] Run regression tests; real-money payments and physical-device checks remain outside this sandbox verification.

# Restore authenticated catalogue visibility
- [x] Remove the recursive administrator permission check without broadening data access.
- [x] Verify products and featured creators while signed in, without purchases or notifications.

# Edit own listings
- [x] Add editing from own products, reusing all existing listing fields and retaining existing uploads.
- [x] Protect owner-only saves and retain moderation and immutable shared links.
- [x] Test validation and verify an authenticated edit/save through the interface.

# Fairer dispute terms
- [x] Remove the contractual penalty and set platform dispute resolution at 7 business days.
- [x] Verify the revised terms and prepare the creator message.

# Automatic guest account creation
- [x] Replace manual-signup redirection with automatic passwordless account creation from the guest email.
- [x] Return the verified buyer to the same product and test the complete guest entry flow.

# Product price reductions
- [x] Undo price-reduction display and tracking at the user's request, preserving guest checkout.
- [x] Verify original prices and unchanged guest checkout (10 rule tests; catalogue/product browser check without ordering).

# Product SEO audit
- [x] Align product titles and descriptions; include public seller information in Product structured data.
- [x] Verify public product metadata, all 14 published sitemap entries and robots rules, retaining page-specific updated_at lastmod values (9 tests and server HTML checks).

# VLND hybrid social reel
- [x] Agree the 18-second outline and generation estimate with the user.
- [x] Prepare real catalogue/profile screenshots and generated-scene previews; user approved the look and continuation.
- [ ] Generate approved clips, animate captions and deliver a checked vertical reel.

# Uncropped covers and optional manual cropping
- [x] Show full covers in catalogue, product pages and product thumbnails.
- [x] Add optional crop with drag, zoom, proportions, cancel and original restoration to listing creation/editing.
- [x] Verify crop export, drag/zoom, cancellation and original restoration on a test account; check actual guide covers on mobile/desktop.

# Clear catalogue prices and aligned covers
- [x] Show one buyer-inclusive price, honestly marked “od” where payment methods differ, without changing charges.
- [x] Use neutral cover backgrounds, full covers, subtle shadows and aligned card text.
- [x] Verify pricing tests and desktop/mobile catalogue presentation (9 passing pricing tests and browser checks).

# Creative Market-inspired homepage
- [x] Replace the large photo with a compact editorial introduction and flat categories.
- [x] Simplify product cards, show public creator names and move creator promotions below products.
- [x] Verify mobile/desktop browsing, filters and expansion without changing checkout (13 regression tests and browser checks passed).

# Supplied-banner homepage layout
- [x] Apply homepage-only Figtree layout, header, search and supplied banners.
- [x] Show 12 products with more button and compact first-creators strip only.
- [x] Verify 390px and desktop, search/category navigation and unchanged other pages (browser checks and 13 regression tests passed).

# Search-results presentation and homepage additions
- [x] Separate active search/category results with existing filters and sorting, desktop/mobile layouts and clear action.
- [x] Replace supplied banners and add standard homepage search strip and product heading.
- [x] Check 390px/desktop search, filters, sorting, clearing and unchanged homepage grid.

# Match remaining pages to the homepage
- [x] Replace the old non-home header navigation with a compact menu, centered logo and account controls.
- [x] Scope Figtree, white surfaces and restrained styling to the remaining platform without changing the homepage.
- [x] Verify mobile/desktop pages, navigation and homepage preservation.

# Consistent service and account menus
- [x] Separate public navigation from grouped personal actions and unify desktop account order.
- [x] Add mobile unread indicators using existing counts and provide desktop-home menu access.
- [x] Verify guest and test-account menus at 390px/1280px, public navigation, account order and simulated unread counts; no horizontal overflow.

# Mobile search and Polish word matching
- [x] Set mobile catalogue inputs to 16px to prevent iOS focus auto-zoom without disabling manual zoom; physical Safari remains untested.
- [x] Match Polish word families and small spelling differences while preserving filters and ordering.
- [x] Test search, categories, sorting, clearing and mobile layout at 390px/1280px; 86 tests passed.

# Sub-pages in the Creative Market style (homepage, product pages and profiles unchanged)
- [x] Shared page layout, headings, hairline lists, underlined tabs, cover collage and line-icon topics.
- [x] Public pages: affiliate page, help, guides, legal documents, copyright report, sign-in, password reset, 404.
- [x] Account pages: dashboard, exchanges, messages, notifications, likes, disputes, my data, listing form.
- [x] Check 390px and desktop as a guest and on a test account.

# Security review
- [x] Close public profile writes, test payments on the public site, admin by e-mail, over-broad member writes and file swaps.
- [ ] After the user publishes: restrict product_likes reads to the owner (the published version still counts likes directly).
- [ ] User decision: rules against buying through one's own second-account referral link.
- [ ] Caller check for the hourly escrow address; the existing schedule cannot be migrated automatically.

# Registration after a guest download
- [x] Offer prefilled mailbox password recovery for existing-account signup responses without changing downloads or confirming email ownership.
- [x] Verify duplicate and new signup responses on desktop/mobile using intercepted auth requests; 12 regression tests passed. Actual email delivery remains unverified.

# Creator banners and product panels
- [x] Let creators upload, save and remove their own public profile banner securely.
- [x] Open creator profiles at the banner while keeping navigation accessible above.
- [x] Match desktop product-panel sizes with scrolling only in the content panel; retain mobile usability.
- [x] Verify banner persistence and removal on a test account, public profile entry at 1280/390px and product layout at 1280/390px; 16 regression tests passed.

# Naffy-inspired purchase panel
- [x] Show the buyer email also while signed in, original payment logos and a clear purchase summary without changing payments.
- [x] Verify email as a guest and on a test account, method switching, summary totals, loaded logos, equal desktop panels and no overflow at 390/320px; 14 pricing tests passed. No payment executed.

# Cookie settings
- [x] Open cookie settings as their own closable dialog, connect the analytics choice to the statistics and delete affiliate cookies on withdrawal.
- [x] Verify first visit, later change, cancel, earlier saved answers and the signed-in record at 1280/390/320px; 100 tests passed.
- [x] Keep the affiliate referral when a visitor accepts cookies only after opening the link; a declined consent still stores nothing.

# Balanced product presentation
- [x] Larger full cover and cover-coloured flowing background.
- [x] Distribute checkout across the right panel without internal scrolling; preserve payment controls and legal notice.
- [x] Verify 1280×1800, 1440×900, 1280×768, 1024×680, 838×740 and 390×844 layouts and payment-method switching.

# Clear product panels and free files
- [x] Darken the cover-coloured background and add soft panel shadows.
- [x] Compact free and owned-product panels without changing collection or download rules.
- [x] Verify paid/free presentation on desktop and mobile, plus successful free collection and owned-file controls on a test account.
