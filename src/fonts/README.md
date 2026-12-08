Self-hosted variable fonts (Latin subset), all under the SIL Open Font License 1.1:

- Bricolage Grotesque — display
- Instrument Sans — body
- JetBrains Mono — data and labels

They are loaded with `next/font/local` in `src/app/layout.tsx`, so the build never
depends on fonts.googleapis.com being reachable.
