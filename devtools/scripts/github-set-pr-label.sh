#!/usr/bin/env bash
set -e

# Applies LABEL to PR_NUMBER, removing any other size/* labels
# LABEL is calculated by git-diff-label-calc.sh (see the labeler workflow)

if [ -z "$PR_NUMBER" ]; then
    echo "PR_NUMBER is not set"
    exit 1
fi
if [ -z "$LABEL" ]; then
    echo "LABEL is not set"
    exit 1
fi

# Remove any existing size/* labels
for label in $(gh pr view "$PR_NUMBER" --json labels --jq '.labels[] | select(.name | startswith("size/")) | .name'); do
    if [ "$label" == "$LABEL" ]; then
        continue # Skip the label we want to add
    fi
    gh pr edit "$PR_NUMBER" --remove-label "$label"
done

gh pr edit "$PR_NUMBER" --add-label "$LABEL"
