# Supabase public database CA

`supabase-root-2021.crt` is a public trust certificate, not a private key or account credential. It was downloaded on 3 December 2026 over verified HTTPS from the certificate link shown in the authenticated settings for the isolated MoveAMotor QA Supabase project:

https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt

- Subject and issuer: `C=US, ST=Delware, L=New Castle, O=Supabase Inc, CN=Supabase Root 2021 CA`.
- Critical basic constraint: `CA:TRUE`; its self-signature verifies.
- Valid from 28 April 2021 10:56:53 UTC until 26 April 2031 10:56:53 UTC.
- SHA-256 certificate fingerprint: `80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA`.

With `MOBILE_QA_MODE=true`, the Prisma 6 connection builder sets an absolute `sslcert` path to this file, requires TLS and retains strict certificate validation. Next.js explicitly includes this single certificate in every server trace. Other deployments retain their existing connection configuration.

This repairs the QA runtime's missing CA trust; it does not bypass certificate verification or prove a successful hosted connection. Verify the new deployment's health and fixture login after release. Before replacing or renewing the certificate, confirm its source in Supabase settings, inspect the CA constraints and validity, and update the pinned fingerprint test.

Prisma 6 connection parameters: https://www.prisma.io/docs/orm/v6/overview/databases/postgresql#configuring-an-ssl-connection
