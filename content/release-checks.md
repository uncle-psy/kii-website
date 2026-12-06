# Institute website release checks — December 6, 2026

## Website and accessibility

- Browser checked at 375, 768, 1024, and 1440 CSS pixels: no horizontal overflow.
- Mobile menu opens and closes; partnership and grant conditional fields show/hide and disable irrelevant inputs.
- Local fonts and page images load; no broken local links or duplicate IDs.
- Seven directors, the original CAT-FAWN identity, original video, and legacy section anchors retained.
- YouTube playback verified on desktop and 375-pixel mobile; mobile embed retains 16:9 ratio.
- Keyboard navigation and biography disclosure verified. Skip link explicitly focuses the main content after its accessibility fix.
- Minimum measured normal text contrast across the used solid foreground/surface combinations: 5.01:1. Image-backed text requires visual assessment; it is not included in that numeric claim.
- Reduced-motion stylesheet disables animation, transitions, and smooth scrolling. OS/browser reduced-motion emulation was not exercised.

## Submission service

- Seventeen automated backend and storage-adapter tests passed: validation, attachments, required fields, conditional fields, durable saving before notification, failure retry, duplicate prevention, rate limiting, origin checks, configuration checks, and retry authorization.
- Missing-configuration errors were verified in staging before email connection; success confirmation was verified on the live form after connection.
- Private Vercel Blob store and retry secret are configured for preview and production.
- With user approval, connected the existing kiduna-email Resend service to preview and production. kiduna.ai is verified; the sender is Kinship Intelligence Institute <partnerships@kiduna.ai>.
- Two synthetic inquiries reached david@kiduna.ai in the Inbox. The attachment-bearing inquiry retained its conditional answers and original 201-byte test document; the received attachment text matches the original.
- Inspected the private saved record and verified its sent status and provider message ID.
- Manually ran the scheduled retry and verified it recovered the previously pending attachment inquiry. Retry schedule is active every 15 minutes.
- Corrected real SDK conflict detection and requested uncompressed record reads to preserve strong ETags for conditional delivery claims. Regression tests cover both.

## Release status

Published through the existing main branch to https://kinship.institute/ (redirects to https://www.kinship.institute/). Vercel production is Ready. Private persistence, actual inbox delivery, supporting attachment, and retry recovery are verified. See README.md for the rollback checkpoint and deployment workflow.
