#!/bin/bash
# One command for every update of the live new page: prepares and checks it, and publishes only when told so.
#     prototype/update_page.sh <commit with the packed page in docs/trial> <checkout of the published branch> <work folder> [laptop|phone]
#     prototype/update_page.sh --publish <commit> <checkout> <work folder> "<commit message>"      only what was checked, on top of the state it was checked against
#     prototype/update_page.sh --return <earlier commit of the published branch> <checkout> <work folder> "<commit message>"      the way back, at once
# WITH_WEBKIT=1: Safari and iPhones get the new page again, with a net for the case that it stops there (NET in launch.py; else they stay on classic/ as long as the live page sends them there).
# KNOWN_RIDES=<number>: with new timetables, exactly this many impossibly fast rides (checks/impossible_rides.py) were looked at and accepted.
# RIDES_DATA=<absolute folder>: the country-data the page was packed from, if it is not the one here.
# WITH_LEGAL_NOTICE=1: legal-notice.html is taken from web/ of the packed commit; what changes is printed.
# WITH_PRIVACY=1: the text of privacy.html is taken from web/ of the packed commit too; what changes is printed.
# WITH_HEAD=1: title, description and link picture (preview-*) are those of web/index.html in the packed commit.
# KEEP_ALSO=<commit>: the files of this earlier version of the published branch stay too, for pages open since then (when updates follow each other quickly).
# WITHOUT_OLD_TRIAL=1: the files of the trial before the launch go; trial/index.html stays and leads to the root.
# In the work folder: packed/ and new/ and back/ (the way back to the state before); all are made afresh.
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd); mode=check; case "$1" in --publish|--return) mode=${1#--}; shift;; esac
checkout=$(cd "$2" && pwd); mkdir -p "$3"; work=$(cd "$3" && pwd); commit=$(git -C "$checkout" rev-parse "$1^{commit}"); branch=claude/stoic-hawking-4248ij
git -C "$checkout" fetch -q origin "$branch"; head=$(git -C "$checkout" rev-parse HEAD)
[ -z "$(git -C "$checkout" status --porcelain)" ] || { echo "The checkout has changes"; exit 1; }
[ "$head" = "$(git -C "$checkout" rev-parse "origin/$branch")" ] || { echo "The checkout is not the published state"; exit 1; }
unpack() { rm -rf "${work:?}/$3"; mkdir "$work/$3"; git -C "$checkout" archive "$1" "$2" | tar x -C "$work/$3"; }
publish() {   # <folder>: only page/, index.html, legal-notice.html, privacy.html and classic/index.html are taken over; trial/ only loses files, and only if the prepared folder has none of them
  rm -rf "${checkout:?}/docs/page"; cp -al "$1/page" "$checkout/docs/page"; cp --remove-destination "$1/index.html" "$checkout/docs/index.html"; cp --remove-destination "$1/legal-notice.html" "$checkout/docs/legal-notice.html"; cp --remove-destination "$1/privacy.html" "$checkout/docs/privacy.html"; for picture in "$1"/preview-*; do cp --remove-destination "$picture" "$checkout/docs/"; done; cp --remove-destination "$1/classic/index.html" "$checkout/docs/classic/index.html"
  git -C "$checkout" add -A docs/page docs/index.html docs/legal-notice.html docs/privacy.html "docs/preview-*" docs/classic/index.html
  if [ "$(cd "$1/trial" && find . -type f)" = ./index.html ]; then git -C "$checkout" ls-files -z docs/trial ":!docs/trial/index.html" | xargs -0r git -C "$checkout" rm -q --; fi
  diff -rq "$checkout/docs" "$1"
  git -C "$checkout" commit -qm "$2" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; git -C "$checkout" push -q origin "HEAD:$branch"
  echo "pushed $(git -C "$checkout" rev-parse --short HEAD) $(date -u +%T) UTC"
}
if [ $mode = publish ]; then
  [ "$(cat "$work/passed" 2>/dev/null)" = "$commit $head" ] || { echo "Not checked in this form"; exit 1; }
  publish "$work/new" "$4"; exit
fi
rm -rf "${work:?}/passed" "${work:?}/new" "${work:?}/back"
if [ $mode = return ]; then
  unpack "$commit" docs earlier; python3 -I "$here/prototype/launch.py" --return "$checkout/docs" "$work/earlier/docs" "$work/back"; publish "$work/back" "$4"; exit
fi
unpack "$commit" docs/trial packed
[ -z "${WITH_LEGAL_NOTICE:-}" ] || git -C "$checkout" show "$commit:web/legal-notice.html" > "$work/legal-notice.html"
regions=$(cd "$work/packed/docs/trial" && ls -d regions-*/)
if [ ! -d "$checkout/docs/page/$regions" ]; then   # new timetables: no ride may be impossibly fast
  (cd "$here" && python3 -I checks/impossible_rides.py all --data "${RIDES_DATA:-country-data}") > "$work/rides.txt" || true; found=$(tail -1 "$work/rides.txt")
  case "$found" in "No impossible ride"|"${KNOWN_RIDES:-none} impossible rides in all") echo "$found";;
    *) grep "^    " "$work/rides.txt" || true; echo "Stopped: ${found:-the check of the rides failed}"; exit 1;; esac
fi
[ -z "${WITH_HEAD:-}" ] || { unpack "$commit" web head; }
guard=; if git -C "$checkout" cat-file -e "$commit:web/startguard.js" 2>/dev/null; then git -C "$checkout" show "$commit:web/startguard.js" > "$work/startguard.js"; guard=1; fi
[ -z "${KEEP_ALSO:-}" ] || git -C "$checkout" show "$KEEP_ALSO:docs/page/files.json" > "$work/keep-also.json"
python3 -I "$here/prototype/launch.py" --update "$checkout/docs" "$work/packed/docs/trial" "$work/new" ${guard:+--guard="$work/startguard.js"} ${KEEP_ALSO:+--keep-also="$work/keep-also.json"} ${WITH_WEBKIT:+--with-webkit} ${WITHOUT_OLD_TRIAL:+--without-old-trial} ${WITH_LEGAL_NOTICE:+--legal-notice="$work/legal-notice.html"} ${WITH_HEAD:+--head="$work/head/web"}
if [ -n "${WITH_PRIVACY:-}" ]; then      # the mark of its style sheet stays
  mark=$(grep -oE 'notice\.css\?v=[0-9a-f]+' "$checkout/docs/privacy.html"); git -C "$checkout" show "$commit:web/privacy.html" | sed "s/\"notice\.css\"/\"$mark\"/" > "$work/privacy.html"; [ "$(grep -c "$mark" "$work/privacy.html")" = 1 ]
  cp --remove-destination "$work/privacy.html" "$work/new/privacy.html"; diff "$checkout/docs/privacy.html" "$work/new/privacy.html" || true
fi
[ -z "${WITH_LEGAL_NOTICE:-}" ] || diff "$checkout/docs/legal-notice.html" "$work/new/legal-notice.html" || true
python3 -I "$here/prototype/launch.py" --return "$work/new" "$checkout/docs" "$work/back"
cmp "$checkout/docs/index.html" "$work/back/index.html"; diff -rq "$checkout/docs/data" "$work/new/data"; diff "$checkout/docs/classic/index.html" "$work/new/classic/index.html" || true
node "$here/checks/site/files_check.js" "$work/new"      # every file the page can ask for is there; a missing one stops here
node "$here/checks/site/${UPDATE_CHECK:-update_check.js}" "$checkout/docs" "$work/new" "$work/back" ${4:-}
[ -n "${4:-}" ] || echo "$commit $head" > "$work/passed"
