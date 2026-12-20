#!/bin/bash
# Use an existing local development team, never store the profile in the served project.
set -euo pipefail
umask 077
cd "$(dirname "$0")/../.."
team=${DEVELOPMENT_TEAM:-}
if [[ -z "$team" ]]; then
    team=$(security find-certificate -a -c 'Apple Development' -p |
        openssl crl2pkcs7 -nocrl -certfile /dev/stdin |
        openssl pkcs7 -print_certs -noout |
        sed -nE '/^subject=/s/.*OU ?= ?([A-Z0-9]{10}).*/\1/p' | sort -u)
fi
if ! [[ "$team" =~ ^[A-Z0-9]{10}$ ]]; then
    echo '請從 Xcode 確認團隊後設定 DEVELOPMENT_TEAM。' >&2
    exit 1
fi
out="$HOME/Library/Developer/Xcode/DerivedData/DecisionDice-local"
xcodebuild -project mobile/ios/DecisionDice.xcodeproj -scheme DecisionDice \
    -configuration Release -destination 'generic/platform=iOS' -allowProvisioningUpdates \
    DEVELOPMENT_TEAM="$team" -derivedDataPath "$out" build
app="$out/Build/Products/Release-iphoneos/DecisionDice.app"
codesign --verify --strict "$app"
cmp "$app/index.html" dist/player/index.html
echo "$app"
# Installation is always targeted to an explicitly selected phone.
if [[ -n "${IOS_DEVICE:-}" ]]; then
    xcrun devicectl device install app --device "$IOS_DEVICE" "$app"
    xcrun devicectl device process launch --device "$IOS_DEVICE" io.github.fjck810536.decisiondice
fi
