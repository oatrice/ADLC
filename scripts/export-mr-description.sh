#!/usr/bin/env bash
set -euo pipefail

# Helper script to export walkthrough.md and manual_verification.md
# into GitLab / GitHub MR description format according to ai_agent_artifact_lifecycle.md

TARGET_DIR="${1:-.}"
WALKTHROUGH="${TARGET_DIR}/walkthrough.md"
VERIFICATION="${TARGET_DIR}/manual_verification.md"
OUTPUT="${2:-mr_description.md}"

echo "Generating MR Description from ${TARGET_DIR}..."

cat <<EOF > "${OUTPUT}"
## Summary & Context
Automated Pull / Merge Request generated via ADLC (Agentic Development Life Cycle).

EOF

if [ -f "${WALKTHROUGH}" ]; then
    echo "Appending ${WALKTHROUGH}..."
    cat <<EOF >> "${OUTPUT}"
## Walkthrough & Key Changes
$(cat "${WALKTHROUGH}")

---
EOF
else
    echo "Warning: ${WALKTHROUGH} not found."
fi

if [ -f "${VERIFICATION}" ]; then
    echo "Appending ${VERIFICATION}..."
    cat <<EOF >> "${OUTPUT}"
## Verification & Testing Steps
$(cat "${VERIFICATION}")

---
EOF
else
    echo "Warning: ${VERIFICATION} not found."
fi

echo "✔ Successfully generated: ${OUTPUT}"
echo "You can now use: glab mr create --description \"$(cat ${OUTPUT})\" --target-branch staging"
