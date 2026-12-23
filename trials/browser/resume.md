# Does the browser go on with a download that broke off?

**On our site no browser tried does, and the first version of the patch would not have helped. With a small addition it works.** 23 December 2026, WebKit for Linux 2.52.6 and Chromium 159, `resume.py`: a local server cuts a 15 MB file twice, by closing or resetting the connection.

**How the real server answers.** GitHub Pages compressed all eight data files looked at (9 KB to 3.7 MB) on the way and marked them with a weak ETag (`W/"..."`). It gives a part of a file only to a request that does not accept compression and that names the mark without `W/`; then the bytes are those of the file. With another mark it sends the whole file. Checked with a few requests for one file of 0.6 MB.

| Server like GitHub Pages | WebKit (2 runs) | Chromium, normal window (1 run) |
|---|---|---|
| Page as published: MB sent for a file of 15 MB with two breaks | 30 | 30 |
| With `data.js.patch` of the trial "go-on-loading" | 30: the patch leaves weak marks alone | 30 |
| With `go-on-despite-gzip.patch` on top | **15** | **15** |

- All finished downloads had the right bytes.
- What has arrived counts unpacked, so it fits the positions in the uncompressed file. Both browsers ask for a range with `Accept-Encoding: identity` by themselves, as the [web standard for fetch](https://fetch.spec.whatwg.org/#http-network-or-cache-fetch) wants.
- If a browser did not, the server would send the whole file, and the page would start again as today.
- Without compression on the server Chromium asks for the rest by itself in a normal window; WebKit does not even then.
- Loading the page again after a break starts the file from the beginning in both, also with the patches.
- Compression on the way saves about 0.2% on these files, so the uncompressed rest costs nothing worth naming.

**Not tested:** Safari on an iPhone, which uses Apple's own network layer; Firefox; breaks on the real site; HTTP/2 or HTTP/3; the second request that the page runs beside a slow one; a file that changes between two tries with the addition.
