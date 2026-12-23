"""Packs a zip file again as small as deflate allows:  python3 -I prep/repack_zip.py <from.zip> <to.zip>"""
import sys
import zipfile

with zipfile.ZipFile(sys.argv[1]) as source, zipfile.ZipFile(sys.argv[2], "w", zipfile.ZIP_DEFLATED, compresslevel=9) as target:
    for name in sorted(source.namelist()):
        entry = zipfile.ZipInfo(name)                      # no clock time, so that the same contents give the same file
        entry.compress_type = zipfile.ZIP_DEFLATED
        with source.open(name) as inside, target.open(entry, "w", force_zip64=True) as outside:
            while block := inside.read(1 << 22):
                outside.write(block)
