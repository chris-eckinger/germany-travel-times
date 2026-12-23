# Denmark with the operators whose calendar ends at New Year

The published Danish files (site of commit a528757) with the ferries of Ærøfærgerne and Samsø Rederi, the buses on Ærø and coach 980 added. No station, trip or tile has another number than before; the new ones stand at the end. This folder holds only what changed: the outline and the link with Germany stay as they are.

To take it over where `data/denmark` was built:

    python3 -I prep/unpack_built.py country-data/denmark/built data/denmark/built
    cp country-data/denmark/tiles/* data/denmark/tiles/

Then package as usual. `country-data/sweden/link-denmark/built-for.json` already names the new files. How it was made and checked: `TECHNICAL-NOTES.md`, 14.4, "Danish operators whose calendar ends".
