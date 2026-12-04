"""Automated workspace backup service with snapshot retention."""

from __future__ import annotations

import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict

from app.config import settings


def create_daily_workspace_backup(keep_last: int = 14) -> Dict:
    """
    Archive workspace JSON databases into storage/backups/ and prune snapshots beyond keep_last.
    """
    base = settings.storage_path
    workspace_dir = base / "workspace"
    backups_dir = base / "backups"
    backups_dir.mkdir(parents=True, exist_ok=True)

    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    archive_path = backups_dir / f"depthforge-workspace-{stamp}.zip"

    files_archived = 0
    with zipfile.ZipFile(archive_path, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        if workspace_dir.exists():
            for item in sorted(workspace_dir.iterdir()):
                if item.is_file() and item.suffix == ".json":
                    zf.write(item, arcname=item.name)
                    files_archived += 1

    # Prune old snapshots beyond retention limit
    existing = sorted(backups_dir.glob("depthforge-workspace-*.zip"), reverse=True)
    pruned = 0
    for stale in existing[keep_last:]:
        try:
            stale.unlink()
            pruned += 1
        except Exception:
            pass

    return {
        "backup_file": archive_path.name,
        "files_archived": files_archived,
        "size_bytes": archive_path.stat().st_size,
        "pruned_old_backups": pruned,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
