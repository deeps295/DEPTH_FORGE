"""Standalone daily backup script suitable for cron or Windows Task Scheduler."""

import json
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.services.backup_service import create_daily_workspace_backup  # noqa: E402

if __name__ == "__main__":
    result = create_daily_workspace_backup(keep_last=14)
    print(json.dumps(result, indent=2))
