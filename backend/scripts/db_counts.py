"""Print row counts for every Phase 2 table (quick DB sanity check)."""

import sqlite3
import sys
from pathlib import Path

db_path = Path(__file__).resolve().parents[1] / "meetly.db"
if not db_path.exists():
    print("no database at", db_path)
    sys.exit(1)

TABLES = [
    "users",
    "meetings",
    "meeting_participants",
    "participants",
    "transcript_segments",
    "transcript_annotations",
    "summaries",
    "action_items",
    "topics",
    "meeting_topics",
    "notes",
    "tags",
    "note_tags",
]

con = sqlite3.connect(db_path)
for table in TABLES:
    count = con.execute(f"select count(*) from {table}").fetchone()[0]
    print(f"{table}={count}", end=" ")
print()
con.close()
