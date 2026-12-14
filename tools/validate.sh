#!/bin/sh
# Based on europass-cv by Stefano Zeppieri (2026), CC BY 4.0. Modifications are documented in NOTICE.md.
exec python3 "$(dirname "$0")/validate.py" "$@"
