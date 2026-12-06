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

- Fourteen automated backend tests passed: validation, attachments, required fields, conditional fields, durable saving before notification, failure retry, duplicate prevention, rate limiting, origin checks, configuration checks, and retry authorization.
- Staging rejects submissions with an honest unavailable message while email configuration is incomplete. It does not show a false success confirmation.
- Private Vercel Blob store and retry secret are configured for preview and production.
- Existing Resend connection is pending user approval for Vercel's requested domain permissions.
- Actual private-record persistence, attachment retrieval, and receipt at david@kiduna.ai still require an end-to-end test after that connection.

## Release status

The feature branch is deployed for review. Production remains on the pre-rebuild version until the email connection and end-to-end checks pass. See README.md for the rollback checkpoint and deployment workflow.
