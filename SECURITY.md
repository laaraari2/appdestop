# Security and release hardening

This project handles sensitive school records. Treat the desktop application and its LAN mode as security-sensitive software.

## Immediate actions for the repository owner

1. **Rotate the Windows code-signing certificate credentials.** A signing password was committed to repository history. Removing it from the current file does not remove it from previous commits. Change the certificate password with the certificate provider/tooling where possible. If the private certificate file was ever committed or otherwise exposed, revoke/replace the certificate and issue a new one.
2. Review repository history, release artifacts, build logs, backups, and local copies for exposed signing material. Do not paste secrets into issues or commit messages.
3. Reissue activation codes after replacing the legacy embedded HMAC design. The legacy verification secret has been distributed inside the application and must be considered public.
4. Confirm all sample names, contact details, identifiers, and school records are synthetic before publishing or distributing the repository.

## Windows code signing

The build configuration no longer stores a certificate password or certificate path in `package.json`.

For a release build, provide signing credentials only through the build environment using electron-builder's supported environment variables:

- `CSC_LINK`: path to a locally stored PFX/P12 file, or a secure CI secret reference supported by the build environment.
- `CSC_KEY_PASSWORD`: certificate password.

Keep the certificate file outside the repository. Do not put either value in source files, `.env` files committed to Git, command-line arguments recorded in logs, or CI output. Configure them as protected CI secrets or temporary environment variables in a trusted release workstation. Verify the signing identity and timestamped signature on the resulting installer before publishing.

If signing credentials are not configured, build unsigned artifacts only for local testing; do not present them as authenticated official releases.

## Critical application security work still required

### LAN server

The current LAN server binds to all network interfaces and exposes store read/write endpoints without visible request authentication. Before enabling server mode in production:

- Require authenticated, short-lived client credentials for every data endpoint.
- Authorize each operation and restrict writable store keys.
- Remove wildcard CORS and allow only explicitly configured trusted origins.
- Enforce request body limits, content-type checks, schema validation, timeouts, and rate limits.
- Avoid returning the full store to unauthenticated clients.
- Prefer TLS for traffic crossing untrusted networks; do not expose the service to the public internet.
- Make server mode opt-in and show a clear warning until authentication is configured.

### Activation system

The current HMAC verification key is embedded in the distributed application. A secret shipped to client devices cannot remain secret. Replace the design with asymmetric signatures:

- Keep the Ed25519 (or equivalent) private signing key offline and outside this repository.
- Embed only the public verification key in the application.
- Generate and sign licenses in a separate trusted license-management tool.
- Plan a controlled migration/reissue for existing licenses; do not silently invalidate customer licenses.

### User authentication

PIN comparison in renderer code is not a security boundary. Require first-run credential setup, store salted password hashes using a suitable password-hashing algorithm, add throttling/lockout, and perform authorization in the main process or another trusted boundary.

## Verification checklist

- [ ] Signing password rotated; exposed certificate replaced if the private key was exposed.
- [ ] Repository history and published artifacts reviewed for secrets.
- [ ] Activation signing migrated to an offline private key and embedded public key.
- [ ] LAN endpoints authenticated and authorized; CORS restricted.
- [ ] Default/demo credentials removed from production data.
- [ ] Sample personal data verified synthetic.
- [ ] Windows installer signature verified on a clean machine.
- [ ] Backup/restore and LAN integration tests pass.
