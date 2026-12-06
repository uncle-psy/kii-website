# Kinship Intelligence Institute

The production website at https://www.kinship.institute/ uses a static editorial frontend and Vercel Node.js functions for partnership inquiries. The existing Vercel project is `kii-website`, connected to `uncle-psy/kii-website`.

## Editing and building

- `content/homepage.md` preserves the December 6, 2026 supplied editorial baseline. `content/partnership.html` implements the later partnership update and replaces its original contact section.
- `scripts/build.py` generates the committed `index.html`. Install `requirements-build.txt` before using it. Vercel does not need Python: it serves the committed generated output.
- `assets/colors_and_type.css` contains the original Kinship Design Kit v1.0.0 / Kiduna Design System v0.6 root tokens, plus local WOFF2 font declarations. `assets/site.css` is the responsive Institute layer.
- `npm ci && npm test && npm run build` tests the backend and assembles the public website. `public/` is generated and ignored. Reference archives, source copy, scripts, and tests are not published.
- Four supplied original illustrations have optimized WebP variants. All seven original portraits remain in `assets/people/`; the page uses optimized WebP copies. `content/asset-provenance.json` records artwork sources and sizes.

## Partnership submissions

`POST /api/partnership` accepts the same-origin multipart form. Required fields: name, email, project description. Conditional sponsorship/grant fields and all other details are optional. Attachments: up to three files totaling 3 MB, validated on client and server for size, extension, and basic file signature. Supported: PDF, DOC/DOCX, PPT/PPTX, TXT, JPEG, PNG. Validation is not a malware-scan claim. Larger materials may be linked.

Each complete inquiry—including the original attachment bytes—is saved atomically as a private JSON record in Vercel Blob. Original files are base64-encoded inside that record with filenames, MIME types, byte lengths, and SHA-256 checksums. No public inquiry or attachment read endpoint exists. Preview and production use separate prefixes. Authorized administrators can retrieve a record through the Vercel storage dashboard; use `scripts/export-inquiry.mjs` to extract its files locally.

Email notifications go only to **david@kiduna.ai**, with the submitter’s email as Reply-To. Resend receives the inquiry and attachments. A durable notification state remains in each record. If sending fails, the saved inquiry is accepted and `/api/retry-partnership-notifications` retries it every 15 minutes in production. The retry route requires `CRON_SECRET`. ETag claims prevent concurrent sends; Resend idempotency prevents duplicate attempts for 24 hours. A provider-accepted email followed by a prolonged state-write failure can still produce a duplicate after that window; the inquiry reference makes duplicates identifiable. Provider acceptance alone is not inbox-delivery confirmation.

Anonymous rate limiting allows five new inquiries per connection per hour using private, atomically created Blob markers. Network addresses are keyed with the server secret; raw addresses are not stored in inquiry records. Markers expire after two days. The honeypot, bounded request body, origin checks, enum/field validation, and fixed notification recipient provide additional protection. All external links submitted by applicants are treated as text; the backend does not fetch them.

Required deployment environment variables:

- `BLOB_READ_WRITE_TOKEN` (connected private store)
- `RESEND_API_KEY` (existing email integration)
- `RESEND_EMAIL_DOMAIN` or `RESEND_FROM_EMAIL` (verified sender)
- `CRON_SECRET` (private retry authorization and rate-limit salt)

No secrets belong in source control. No Formspree infrastructure is used by the rebuilt site.

## Preserved identity and records

The CAT-FAWN mark, Four Arrows origin story, YouTube video `o-VRMB0-R98`, and seven directors’ names, roles, portraits, and substantive biographies are retained. Legacy anchors `stakes`, `agency`, `alignment`, `hearts`, `eras`, `pillars`, `cat-fawn`, `leadership`, and `contact` resolve to relevant new sections. HEARTS is not described as validated or operational. Public-benefit examples are explicitly intended work.

The footer uses a conservative nonprofit description. The available 2024 IRS recognition letter is historical evidence; current standing was not independently established during this rebuild. No tax-deductibility promise, ownership relationship, revenue commitment, or automatic fiscal sponsorship is asserted.

## Release

Original production checkpoint: `3f238782b6de413199e91b692aead744ab7be1c1`. Local tag: `checkpoint/pre-renewal-rebuild-2026-12-06`. A full pre-change git bundle was saved outside the repository. Stage the feature branch on the existing Vercel project, complete responsive, accessibility, attachment, persistence, email-delivery, and video checks, then release through the existing Git deployment workflow. The pre-change Vercel deployment is `dpl_6oy2HgjxA2xHjuK96hF6ST6XXsP8`.
