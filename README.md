# KINU

A single-user wardrobe on your own computer. Catalogue garments, compare an original with a locally cleaned preview, and upload from an iPhone photo library. Uses React, Spring Boot, Flyway and PostgreSQL. Image cleanup is a colour-based background mask. No AI provider, public gallery or cloud photo sync.

## Run from source

Use Java 21, Maven 3.9+, Node 22+, PostgreSQL 16 and optionally Go 1.27.5 for phone access. Run from the repository root. Create an empty database and a non-superuser role with schema creation permissions. Keep the database bound to loopback. Set environment variables outside the repository.

- SPRING_DATASOURCE_URL (for example jdbc:postgresql://127.0.0.1:5432/closet)
- SPRING_DATASOURCE_USERNAME
- DB_KEY for the database password
- OWNER_KEY for a separate randomly generated secret of at least 32 bytes, encoded as hexadecimal

```sh
npm ci
npm run build
mvn package
java -jar target/kinu-1.jar
```

On a trusted machine open http://127.0.0.1:8174/#YOUR_OWNER_KEY with the real value after the hash. KINU removes the fragment and uses a session cookie. Never share this address. Protect the PC and browser profile. Original photos including embedded metadata are stored in the local database. Back up the database privately.

## Optional iPhone access

Run the following from a second terminal with the same OWNER_KEY. Create an empty private state directory outside the repository first. Replace the example path below.

```sh
cd phone
go test ./...
go build -o kinu-phone .
./kinu-phone /path/to/private-state
```

Sign in through the Tailscale link printed locally. Use a personal, untagged account. From the repository root run `node pair.cjs /path/to/private-state` and open pair.html in that directory. Install Tailscale on the iPhone, sign into the same account, connect and scan the code. Choose Add item, then Photo Library.

The phone listener exists only inside Tailscale. HTTP travels inside its encrypted tunnel. The bridge checks the peer account, host and pairing secret. A QR code stays valid until the bridge restarts. Stop the process to disconnect. Keep the state directory, logs and QR code private. Tailscale handles network coordination. No router forwarding or public hosting is needed.

## Windows launchers

The included Windows shortcuts target a preconfigured local layout. For other machines use the instructions above. The shortcuts expect a private work directory two levels above the repo with access and dbkey files, PostgreSQL binaries in pg, a configured cluster in data on port 55438, Java and Maven directories as specified in build.cmd and the compiled kinu-phone.exe. Do not put that directory in Git.

## Hosted edition

The [cloud folder](cloud/) contains the hosted app with browser-based photo recognition, Office, Traditional and Casual outfit galleries, trip planning, packing checklists and wardrobe gap estimates. The desktop app and hosted edition have separate storage.

Run Node 22 or later. From cloud/ run `npm ci` and `npm run build`. The build downloads and verifies the public model. No wardrobe data is needed. For Vercel, set the project root to cloud/ and output directory to public. Connect a private Vercel Blob store and set KINU_MASTER to a random 32-byte hex string in production secrets. Keep this value backed up privately. Replacing it without migrating encrypted files makes them unreadable.

For your own instance, derive the sign-in key locally from the same KINU_MASTER using `node owner-key.mjs` in a private terminal. Keep both secrets out of Git, build logs and browser bundles. The sign-in key grants full access. Never use production secrets on untrusted preview builds.
