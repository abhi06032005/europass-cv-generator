#!/bin/sh
# Based on europass-cv by Stefano Zeppieri (2026), CC BY 4.0. Copilot changes in NOTICE.md.
exec python3 "$(dirname "$0")/validate.py" "$@"
