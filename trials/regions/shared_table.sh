#!/bin/bash
# Finds the rides of the shared table by calculation, without sample journeys.
# Usage: trials/regions/shared_table.sh <dump folder> <region file: 4 bytes per station> <output folder> [weekday friday saturday sunday] [all|ticket|both]
# Dump folder: as written by trials/regions/dump.mjs or by prototype/always-on/dump.mjs (base, <kind>, <kind>-ticket). Ticket marks are left out when the dump has no ticket folders.
# Result: marks-<kind> and marks-<kind>-ticket, one byte per ride in the order of the dump: 0 not in the table, 1 chosen, 2 crosses a cut. Rides that people only
# sit through are 0, so a trip can have gaps. A kind of day is also looked at from the days beside it, so its file is complete when all kinds have run.
# Marks that are in the output folder already are kept and used (start with an empty folder for a fresh result). Stops when a walk crosses a cut.
# With KEEP_REGIONS=<folder> the results of each region are kept there and the rides chosen in it (weekday, 20 countries: about 6 GB) and taken over next time where nothing has changed.
# Should that fail, everything is calculated afresh. See update_table.sh.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); dump=$1; regions=$(realpath "$2"); output=$3; shift 3
kinds=(); tickets="0 1"
for word in "$@"; do case $word in all) tickets=0 ;; ticket) tickets=1 ;; both) tickets="0 1" ;; weekday|friday|saturday|sunday) kinds+=("$word") ;; *) echo "unknown word: $word" >&2; exit 2 ;; esac; done
[ ${#kinds[@]} -gt 0 ] || kinds=(weekday saturday sunday friday)
work=$output/work; mkdir -p "$work"; ln -sfn "$regions" "$work/regions.i4"
keep=${KEEP_REGIONS:-}; if [ -n "$keep" ]; then mkdir -p "$keep"; KEEP_REGIONS=$(realpath "$keep"); export KEEP_REGIONS; fi
for program in needed ${keep:+needed_keep} choose; do g++ -O3 -march=native -fopenmp -std=c++17 -Wno-ignored-attributes -o "$work/$program" "$here/$program.cpp"; done
for ticket in $tickets; do for kind in "${kinds[@]}"; do
  if [ "$ticket" = 1 ] && [ ! -e "$dump/$kind-ticket" ] && [ ! -e "$dump/$kind/ticket_flags.bin" ]; then echo "== $kind, D-Ticket only: not in the dump, left out"; continue; fi
  case $kind in weekday) number=0 ;; friday) number=1 ;; saturday) number=2 ;; sunday) number=3 ;; esac
  echo "== $kind, $([ "$ticket" = 1 ] && echo "D-Ticket only" || echo "all connections"), $(date +%T)"
  if [ -z "$keep" ] || ! "$work/needed_keep" "$dump" "$work/regions.i4" $number "$ticket"; then
    if [ -n "$keep" ]; then echo "taking over regions did not work: everything afresh. The store is damaged or full: start the next run with an empty one"; fi
    "$work/needed" "$dump" "$work/regions.i4" $number "$ticket"
  fi
  if ! "$work/choose" "$dump" "$work/regions.i4" $number "$ticket" "$output"; then
    [ -n "$keep" ] || exit 1
    echo "choosing with kept rides did not work: once more without"; env -u KEEP_REGIONS "$work/choose" "$dump" "$work/regions.i4" $number "$ticket" "$output"
  fi
  rm -f "$work/regions.i4.pairs-$number$ticket"
done; done
echo "== done, $(date +%T)"
