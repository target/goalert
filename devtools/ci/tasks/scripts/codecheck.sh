#!/bin/sh
set -e

# assert build-env versions are identical
BUILD_ENV_VER=go1.26.3
for file in $(find devtools -name 'Dockerfile*'); do
  if ! grep -q "goalert/build-env" "$file"; then
    continue
  fi
  if ! grep -q "goalert/build-env:$BUILD_ENV_VER" "$file"; then
    echo "build-env version mismatch, expected $BUILD_ENV_VER"
    echo "  $file:"
    echo "  $(grep goalert/build-env "$file")"
    exit 1
  fi
done
for file in $(find devtools -name '*.yml'); do
  if ! grep -q "goalert/build-env" "$file"; then
    continue
  fi
  if ! grep -q "goalert/build-env, tag: $BUILD_ENV_VER" "$file"; then
    echo "build-env version mismatch, expected $BUILD_ENV_VER"
    echo "  $file:"
    echo "  $(grep goalert/build-env "$file")"
    exit 1
  fi
done

CHANGES=$(git status -s --porcelain)

if test "$CHANGES" != ""; then
  echo "Found changes in git:"
  echo "$CHANGES"
  
  # ignore if IGNORE_CHANGES is set
  if [ -z "$IGNORE_CHANGES" ]; then
    exit 1
  fi
fi
