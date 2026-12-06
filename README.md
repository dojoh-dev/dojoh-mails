# dojoh-mails

Internal Bun HTTP service for dojoh.dev transactional email. The service renders
the account-verification and tournament templates, queues them in BullMQ, then
delivers them through the configured SMTP provider.

Set `MAILS_SERVICE_SECRET` to a random secret of at least 32 characters and
provide `MAILS_SMTP_HOST`, `MAILS_SMTP_PORT`, `MAILS_SMTP_USER`,
`MAILS_SMTP_PASSWORD`, and `MAILS_FROM_EMAIL`. Configure Redis with
`MAILS_REDIS_HOST`, `MAILS_REDIS_PORT`, and `MAILS_REDIS_PASSWORD`. The default
delivery limit is one email every five seconds; set `MAILS_RATE_LIMIT_MAX` and
`MAILS_RATE_LIMIT_DURATION_MS` to adjust the maximum jobs per window. Delivery
failures retry with exponential backoff and failed jobs remain in Redis for
inspection. Run locally with `bun run dev`; the server listens on `MAILS_PORT`
(3001 by default).

`GET /health` is unauthenticated. `POST /send` requires the shared secret in
`X-Internal-Secret` and accepts a typed JSON payload for one of the supported
templates. It returns `202 Accepted` once the mail is durably queued; provider
delivery happens asynchronously. In Docker Compose the service is only exposed
on the internal `dojoh-net` network.
