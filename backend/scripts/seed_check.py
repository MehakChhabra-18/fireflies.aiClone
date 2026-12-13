"""Per-meeting segment counts + range/order sanity check for the seed."""

import sqlite3
from pathlib import Path

db_path = Path(__file__).resolve().parents[1] / "meetly.db"
con = sqlite3.connect(db_path)

rows = con.execute(
    """
    select m.title, m.duration_minutes, m.description,
           count(s.id) as segments,
           min(s.start_seconds), max(s.end_seconds)
    from meetings m
    left join transcript_segments s on s.meeting_id = m.id
    group by m.id
    order by m.starts_at
    """
).fetchall()

ok = True
print(f"{'segments':>8}  {'duration':>8}  {'range':>12}  title")
for title, minutes, description, count, lo, hi in rows:
    is_demo = "AMI Meeting Corpus" in (description or "") or "Synthetic TTS sample" in (description or "")
    if is_demo:
        valid = count is not None and count >= 1
        flag = "DEMO" if valid else "BAD "
        if not valid:
            ok = False
        print(f"{flag} {count:>5}  {minutes:>6}m  {lo:>5}-{hi:<5}  {title}")
        continue
    in_range = count is not None and 20 <= count <= 30
    fits = hi is not None and hi <= minutes * 60
    flag = "OK " if (in_range and fits) else "BAD"
    if not (in_range and fits):
        ok = False
    print(f"{flag} {count:>5}  {minutes:>6}m  {lo:>5}-{hi:<5}  {title}")

# every synthetic meeting has a summary + at least one action item
missing = con.execute(
    """
    select count(*) from meetings m
    where coalesce(m.description, '') not like '%AMI Meeting Corpus%'
      and (
        not exists (select 1 from summaries s where s.meeting_id = m.id)
        or not exists (select 1 from action_items a where a.meeting_id = m.id)
      )
    """
).fetchone()[0]
print(f"\nmeetings missing a summary or action items: {missing}")
if missing:
    ok = False

# ordering check: start_seconds must be non-decreasing per meeting
unordered = con.execute(
    """
    select count(*) from (
      select meeting_id, start_seconds,
             lag(start_seconds) over (partition by meeting_id order by sequence) as prev
      from transcript_segments
    ) where prev is not null and start_seconds < prev
    """
).fetchone()[0]
print(f"out-of-order transcript segments: {unordered}")
if unordered:
    ok = False

# speakers must resolve to a participant of the same meeting
orphan_speakers = con.execute(
    """
    select count(*) from transcript_segments t
    where t.participant_id is null
       or not exists (
         select 1 from meeting_participants mp
         where mp.meeting_id = t.meeting_id and mp.participant_id = t.participant_id
       )
    """
).fetchone()[0]
print(f"transcript speakers without a matching meeting participant: {orphan_speakers}")
if orphan_speakers:
    ok = False

print("\nRESULT:", "all seed checks passed" if ok else "FAILURES FOUND")
con.close()
