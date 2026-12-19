#!/usr/bin/env bash
# Temporary: fetch JSE pages so their structure can be inspected before writing the real collector.
set -u
OUT=probe
mkdir -p "$OUT"
UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36 876investments-probe"
fetch () {
  name="$1"; url="$2"
  code=$(curl -sSL -m 40 -A "$UA" -o "$OUT/$name.html" -w "%{http_code}" "$url" || echo "ERR")
  echo "$name $code $url" >> "$OUT/index.txt"
  grep -oE 'href="[^"]+"' "$OUT/$name.html" 2>/dev/null | sed 's/href="//;s/"$//' | sort -u > "$OUT/$name.links.txt" || true
}
: > "$OUT/index.txt"
fetch robots  "https://www.jamstockex.com/robots.txt"
fetch trading "https://www.jamstockex.com/trading/"
fetch gk      "https://www.jamstockex.com/trading/instruments/?symbol=GK"
fetch home    "https://www.jamstockex.com/"
