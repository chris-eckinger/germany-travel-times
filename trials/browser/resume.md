# Does WebKit go on with a download that broke off?

No. Tried on 23 December 2026 with WebKit for Linux 2.52.6 (two runs, the same result) and `resume.py`: a local server cuts a 15 MB file at the half, and the second try at a later point.

| Case | What WebKit asks for at the next try |
|---|---|
| Connection closed or reset in the middle | the whole file, no `Range` |
| Server silent, the page gives up and asks again | the whole file, no `Range` |
| Broken off, then the page loaded again | the whole file, no `Range` |
| Page code with the patch of the trial "go-on-loading", closed or reset | `Range` from the last byte that arrived, with `If-Range` |

With two breaks the published page code fetched 30 MB for the 15 MB file, the patched one 15 MB. The bytes were right in every finished download.

Chromium 159 behaved the same in one run, but in a private window, whose cache is kept small; a normal window may go on by itself.

**Not tested:** Safari on an iPhone, which uses Apple's own network layer; HTTP/2 or HTTP/3; a file that changes between the tries in WebKit; the second request that the page runs beside a slow one.
