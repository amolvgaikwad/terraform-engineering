# Vendored libraries

The site loads these files from its own origin instead of a CDN, so the Content-Security-Policy in `index.html` can allow scripts from `'self'` only. Each file was copied unchanged from the official npm package. The tarball hash matched the registry's `dist.integrity` when it was downloaded on 2026-12-18.

| Package | Files | License | npm tarball integrity |
|---|---|---|---|
| prismjs 1.30.0 | `prism/prism-core.min.js`, `prism-hcl`, `prism-bash`, `prism-json`, `prism-yaml` (`components/*.min.js`) | MIT (`prism/LICENSE`) | `sha512-DEvV2ZF2r2/63V+tK8hQvrR2ZGn10srHbXviTlcv7Kpzw8jWiNTqbVgjO3IY8RxrrOUF8VPMQQFysYYYv0YZxw==` |
| marked 12.0.2 | `marked/marked.min.js` | MIT (`marked/LICENSE.md`) | `sha512-qXUm7e/YKFoqFPYPa3Ukg9xlI5cyAtGmyEIzMfW//m6kXwCy2Ps9DYf5ioijFKQ8qyuscrHoY04iJGctu2Kg0Q==` |
| dompurify 3.5.0 | `dompurify/purify.min.js` (`dist/purify.min.js`) | MPL-2.0 or Apache-2.0 (`dompurify/LICENSE`, `LICENSE-MPL`) | `sha512-LYC0ZkE8P1V42JsRYTwMdme/2ET8SpOc5AA2eOFjP/IadvRd2fwiT4TVz5vkfy0XUx12aS2UaRkTnfVPNOv9vw==` |
| mermaid 10.9.8 | `mermaid/mermaid.min.js` (`dist/mermaid.min.js`, self-contained) | MIT (declared in its `package.json`; the package ships no license file) | `sha512-gmIhmkmD/3DL5lErDV71E/cFUkEbBW4VTFpsJH1HSYjeBICRKOoc4AZem+RNz/FhhCXKBMZiD75bIfBlb2A4yA==` |

## Why these versions

`npm audit` on 2026-12-18 flagged prismjs 1.29.0 (DOM clobbering, GHSA-x7hr-w5r2-h6wg) and mermaid 10.9.1 (it depends on a vulnerable uuid). The Claude-hosted copy uses those two versions. Here they are replaced by the patched releases in the same major version: prismjs 1.30.0 and mermaid 10.9.8, the maintainers' 10.x backport.

One low-severity advisory remains: mermaid's bundled KaTeX (GHSA-238p-pmpm-9mq7). It needs an existing prototype-pollution bug to exploit, and the site renders no math. Every release up to mermaid 12.1.0 is flagged for it, so the fix is the next major version, which would need its own testing.

## Updating a library

1. `npm pack <package>@<version>` and check the tarball's sha512 against `npm view <package>@<version> dist.integrity`.
2. Extract the tarball into an empty folder, copy the same file over the old one, and update this table.
3. Open every lesson locally (`python3 -m http.server` in the repository root) and check that the browser console shows no errors or CSP violations.
