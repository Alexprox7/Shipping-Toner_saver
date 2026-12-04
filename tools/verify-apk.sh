#!/usr/bin/env bash
# Checks that the web app bundled in an APK is exactly the code in this
# repository, and prints the APK's SHA-256 and signing certificate.
#   usage: tools/verify-apk.sh TonerSaver-X.Y.apk
set -euo pipefail
apk=${1:?usage: $0 file.apk}
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
unzip -q "$apk" 'assets/www/*' -d "$tmp"
www="$tmp/assets/www"
fail=0
check() { # bundled-file expected-file
  if cmp -s "$1" "$2"; then echo "OK    ${1#$www/}"; else echo "DIFF  ${1#$www/}"; fail=1; fi
}
# index.html: same as the repo, with the CDN script URLs pointed at the bundled copies
sed -e 's#https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js#lib/pdf.min.js#' \
    -e 's#https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js#lib/pdf-lib.min.js#' \
    "$root/index.html" > "$tmp/index.expected.html"
check "$www/index.html" "$tmp/index.expected.html"
for f in "$root"/css/* "$root"/js/*; do check "$www/${f#$root/}" "$f"; done
for f in "$root"/android/vendor/*; do check "$www/lib/$(basename "$f")" "$f"; done
# nothing extra hidden in the bundle
extra=$(cd "$www" && find . -type f | sed 's#^\./##' | grep -vxF -f <(cd "$root" && { echo index.html; ls css/* js/*; ls android/vendor | sed 's#^#lib/#'; }) || true)
if [ -n "$extra" ]; then echo "EXTRA $extra"; fail=1; fi
echo "SHA-256  $(sha256sum "$apk" | cut -d' ' -f1)  $(basename "$apk")"
if command -v apksigner >/dev/null; then apksigner verify --print-certs "$apk" | grep -m1 'certificate SHA-256'; fi
[ $fail -eq 0 ] && echo "Bundled web code matches this repository." || { echo "Mismatch!"; exit 1; }
