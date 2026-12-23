# Luxembourg with the buses of TICE from Monday to Friday

`docs/` in this commit already holds the repaired files. The files here are for the folder that `package_countries.py` packages from; without them the next packaging would bring the gap back:

- `luxembourg/built/` over `data/luxembourg/built/`; stale `*.raw.bin`, `hops-*` and `trip-ids-*` there belong to the old days
- `luxembourg/link-germany/` over `data/luxembourg/link-germany/`
- `belgium/link-luxembourg/` over `data/belgium/link-luxembourg/`

Files not listed stay as they are: station numbers, tiles, walks, Saturday and Sunday are unchanged. TICE's trips come from 17 December (Monday to Thursday) and 18 December (Friday). In the link files only the numbers of Luxembourg's trips were moved.
