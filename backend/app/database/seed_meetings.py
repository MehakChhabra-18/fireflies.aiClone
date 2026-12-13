"""Metadata for the eight demo meetings.

Transcripts are keyed by ``SeedMeeting.key`` in ``seed_transcripts.py``.
Everything here is plain Python so the seeder can build UUIDs, resolve
participants by email and stay idempotent across restarts.
"""

from datetime import datetime

from app.database.seed_types import (
    SeedActionItem,
    SeedMeeting,
    SeedParticipant,
    SeedSummary,
)

MEETINGS: list[SeedMeeting] = [
    # ------------------------------------------------------------------ #
    SeedMeeting(
        key="sprint-planning",
        title="Sprint Planning — Checkout & Billing Hardening",
        starts_at=datetime(2026, 11, 30, 9, 30),
        duration_minutes=45,
        description=(
            "Commit to the checkout sprint: failed-payment recovery, invoice PDF "
            "export and regression automation, with capacity and risk review."
        ),
        participants=[
            SeedParticipant("Mehak Sharma", "mehak@firefliesclone.app", "Product Engineer", "host"),
            SeedParticipant("Priya Nair", "priya.nair@firefliesclone.app", "Engineering Manager", "host"),
            SeedParticipant("Daniel Okafor", "daniel.okafor@firefliesclone.app", "Backend Engineer"),
            SeedParticipant("Sofia Almeida", "sofia.almeida@firefliesclone.app", "QA Engineer"),
        ],
        topics=["sprint planning", "checkout", "payments", "capacity"],
        summary=SeedSummary(
            content=(
                "The squad committed twenty-four points against roughly fifty-eight "
                "points of capacity. The sprint goal is that a customer whose card "
                "fails can recover without contacting support: an idempotent retry "
                "queue with backoff, a one-click payment update link for guest "
                "checkouts, invoice PDF export reusing the existing renderer, and a "
                "Playwright regression suite that runs inside the pull request "
                "pipeline. 3DS hardening was deliberately deferred to a two-day spike "
                "next sprint, and the EU tax rate change remains the only date-driven "
                "risk."
            ),
            key_points=(
                "- The squad committed twenty-four points against roughly fifty-eight "
                "points of capacity.\n"
                "- The sprint goal is failed-payment recovery without contacting support.\n"
                "- Invoice PDF export reuses the existing renderer; 3DS hardening moves "
                "to a two-day spike.\n"
                "- The EU tax rate change is the only date-driven risk."
            ),
            decisions=(
                "- Failed-payment recovery is the top story at eight points with four "
                "acceptance cases, including a concurrent manual payment.\n"
                "- Invoice export reuses the current PDF renderer at three points; no "
                "new template service this sprint.\n"
                "- 3DS hardening moves to a spike owned by Rahul before any "
                "commitment.\n"
                "- Two points are reserved for support escalations."
            ),
            next_steps=(
                "Mehak books legal office hours on the EU tax rates. Rahul scopes the "
                "3DS spike. Daniel scripts the staging sandbox fixture restore inside "
                "the automation story. Priya publishes the sprint goal to the ticket "
                "header within the hour."
            ),
        ),
        action_items=[
            SeedActionItem(
                "Book legal office hours for the EU tax rate change",
                assignee="Mehak Sharma",
                due="2026-12-03",
                status="done",
                description="Confirm the new VAT rates before checkout changes freeze.",
            ),
            SeedActionItem(
                "Build idempotent retry queue for failed payments",
                assignee="Daniel Okafor",
                due="2026-12-11",
                status="in_progress",
                description="Job table keyed on the charge attempt with exponential backoff.",
            ),
            SeedActionItem(
                "Automate the checkout regression suite with Playwright",
                assignee="Sofia Almeida",
                due="2026-12-11",
                status="in_progress",
                description="Twelve core paths, under ten minutes, wired into the PR pipeline.",
            ),
            SeedActionItem(
                "Script the staging sandbox fixture restore",
                assignee="Daniel Okafor",
                due="2026-12-02",
                status="done",
                description="Runs as part of suite setup so Monday resets stop breaking tests.",
            ),
            SeedActionItem(
                "Scope the 3DS hardening spike",
                assignee="Priya Nair",
                due="2026-12-04",
                status="open",
                description="Two-day spike with real estimates for the next planning session.",
            ),
        ],
    ),
    # ------------------------------------------------------------------ #
    SeedMeeting(
        key="product-review-onboarding",
        title="Product Review — Mobile Onboarding Flow",
        starts_at=datetime(2026, 12, 2, 14, 0),
        duration_minutes=50,
        description=(
            "Thirty-day review of the redesigned mobile sign-up path: completion "
            "lift, remaining drop-off, calendar permissions and invite conversion."
        ),
        participants=[
            SeedParticipant("Ananya Rao", "ananya.rao@firefliesclone.app", "Product Manager", "host"),
            SeedParticipant("Mehak Sharma", "mehak@firefliesclone.app", "Product Engineer"),
            SeedParticipant("Tom Becker", "tom.becker@firefliesclone.app", "UX Designer"),
            SeedParticipant("Léa Martin", "lea.martin@firefliesclone.app", "Data Analyst"),
        ],
        topics=["onboarding", "activation", "mobile", "usability"],
        summary=SeedSummary(
            content=(
                "Sign-up completion rose from sixty-one to seventy-four percent on "
                "iOS and to seventy percent on Android, with median completion time "
                "falling from four minutes ten to two minutes thirty-five. Remaining "
                "drop-off concentrates on the workspace-name step, and Android calendar "
                "permission denials are the largest permanent loss in the flow. The "
                "review agreed three changes: an editable prefilled workspace name, a "
                "calendar prompt deferred until the connect action, and a collapsed "
                "invite step built around a shareable link."
            ),
            key_points=(
                "- Sign-up completion rose to seventy-four percent on iOS and seventy "
                "percent on Android.\n"
                "- Median completion time fell from four minutes ten to two minutes "
                "thirty-five.\n"
                "- Remaining drop-off concentrates on the workspace-name step.\n"
                "- Android calendar permission denials are the largest permanent loss."
            ),
            decisions=(
                "- Prefill the workspace name from the email domain or display name "
                "as a real editable value, not a placeholder.\n"
                "- Remove the calendar permission prompt from sign-up and attach it to "
                "the connect-calendar action in the empty state.\n"
                "- Collapse the invite step to one field plus a share link; move role "
                "selection into settings."
            ),
            next_steps=(
                "The prefill and collapsed invite screens land in Figma by Thursday. "
                "The client-side calendar change ships in the release after the one "
                "already cut. Metrics for the next thirty days are completion rate, "
                "time to complete and invite conversion."
            ),
        ),
        action_items=[
            SeedActionItem(
                "Prefill the workspace name during sign-up",
                assignee="Mehak Sharma",
                due="2026-12-09",
                status="open",
                description="Derive a slug from the email domain or display name, editable.",
            ),
            SeedActionItem(
                "Defer the calendar permission prompt to the connect action",
                assignee="Mehak Sharma",
                due="2026-12-16",
                status="open",
                description="Client-side only; update copy and the Android manifest note.",
            ),
            SeedActionItem(
                "Design the collapsed invite step with share link",
                assignee="Tom Becker",
                due="2026-12-10",
                status="in_progress",
                description="One field, visible share link, roles deferred to settings.",
            ),
            SeedActionItem(
                "Add invite conversion to the thirty-day metric set",
                assignee="Léa Martin",
                due="2026-12-04",
                status="done",
                description="Alongside completion rate and time to complete.",
            ),
        ],
    ),
    # ------------------------------------------------------------------ #
    SeedMeeting(
        key="technical-ingestion",
        title="Technical Discussion — Event-Driven Ingestion Pipeline",
        starts_at=datetime(2026, 12, 3, 11, 0),
        duration_minutes=40,
        description=(
            "Design review for moving the ingestion path from direct writes to a "
            "partitioned queue: ordering guarantees, validation, cutover and cost."
        ),
        participants=[
            SeedParticipant("Daniel Okafor", "daniel.okafor@firefliesclone.app", "Backend Engineer", "host"),
            SeedParticipant("Rahul Verma", "rahul.verma@firefliesclone.app", "Platform Engineer"),
            SeedParticipant("Priya Nair", "priya.nair@firefliesclone.app", "Engineering Manager"),
            SeedParticipant("Mehak Sharma", "mehak@firefliesclone.app", "Product Engineer"),
        ],
        topics=["event pipeline", "idempotency", "migration", "reliability"],
        summary=SeedSummary(
            content=(
                "The team agreed to put a partitioned log in front of the write path "
                "after a single customer sync flattened the primary in September. "
                "Events are keyed by workspace id across four partitions with two "
                "consumers, giving per-workspace ordering only. Validation happens "
                "twice: strictly at the producer and leniently in the consumer, which "
                "quarantines failures into a dead-letter topic instead of dropping "
                "them. Peak volume is about nine hundred events per second and "
                "estimated running cost is roughly two hundred and eighty a month."
            ),
            key_points=(
                "- A partitioned log now sits in front of the write path after a "
                "September incident.\n"
                "- Events are keyed by workspace id across four partitions with two "
                "consumers.\n"
                "- Validation runs at the producer and consumer, with a replayable "
                "dead-letter topic.\n"
                "- Peak volume is about nine hundred events per second at roughly two "
                "hundred and eighty a month."
            ),
            decisions=(
                "- Partition by workspace id; no global ordering guarantee.\n"
                "- Producer-side schema validation plus consumer-side quarantine with "
                "a replayable dead-letter topic.\n"
                "- Two weeks of dual-write with hourly count and hash comparison, "
                "flipping reads after forty-eight clean hours.\n"
                "- The direct write path stays behind a feature flag that is off by "
                "default."
            ),
            next_steps=(
                "Rahul publishes the design document by Wednesday with a sequence "
                "diagram, cost table, rollback steps and the shadow comparison output "
                "format. Daniel pairs on the consumer idempotency work as the first "
                "implementation ticket."
            ),
        ),
        action_items=[
            SeedActionItem(
                "Publish the ingestion design document",
                assignee="Rahul Verma",
                due="2026-12-07",
                status="in_progress",
                description="Sequence diagram, cost table and rollback steps.",
            ),
            SeedActionItem(
                "Implement consumer idempotency keyed on the event id",
                assignee="Daniel Okafor",
                due="2026-12-18",
                status="open",
                description="First implementation ticket, paired with Rahul.",
            ),
            SeedActionItem(
                "Build the dead-letter dashboard and alert",
                assignee="Rahul Verma",
                due="2026-12-14",
                status="open",
                description="Alert above fifty events per minute plus a replay runbook.",
            ),
            SeedActionItem(
                "Add the shadow comparison job to the rollout gate",
                assignee="Daniel Okafor",
                due="2026-12-15",
                status="open",
                description="Row counts and sampled row hashes per workspace, hourly.",
            ),
        ],
    ),
    # ------------------------------------------------------------------ #
    SeedMeeting(
        key="client-northwind",
        title="Client Meeting — Northwind Retail Rollout",
        starts_at=datetime(2026, 12, 4, 16, 0),
        duration_minutes=30,
        description=(
            "Agree the store rollout schedule for the remaining fourteen Northwind "
            "sites, the receipt wording dependency and support coverage."
        ),
        participants=[
            SeedParticipant("Grace Whitfield", "grace.whitfield@firefliesclone.app", "Client Success Lead", "host"),
            SeedParticipant("Marcus Webb", "marcus.webb@northwind-retail.com", "Operations Director"),
            SeedParticipant("Ananya Rao", "ananya.rao@firefliesclone.app", "Product Manager"),
            SeedParticipant("Mehak Sharma", "mehak@firefliesclone.app", "Product Engineer"),
        ],
        topics=["rollout", "client", "firmware", "receipts"],
        summary=SeedSummary(
            content=(
                "Northwind confirmed they would rather delay until January than run a "
                "partial rollout, so the plan is three waves: twenty-eight staged "
                "stores in week one, seven in week two and the final seven finishing "
                "on the twelfth, ahead of the trading freeze on the fourteenth. The "
                "remaining fourteen depend on a point-of-sale firmware update that "
                "drops the terminal off the network for four minutes, so updates run "
                "one till at a time. The approved returns wording arrives the same "
                "day, and the receipt change can only deploy after a store's firmware "
                "is complete."
            ),
            key_points=(
                "- Northwind chose a January rollout over a partial rollout.\n"
                "- Three waves: twenty-eight stores, then seven, then the final seven "
                "finishing on the twelfth.\n"
                "- A point-of-sale firmware update takes each terminal offline for four "
                "minutes.\n"
                "- Receipt changes can only deploy after each store's firmware completes."
            ),
            decisions=(
                "- Three-wave rollout finishing end of day on the twelfth.\n"
                "- Manager-run smoke tests for the first five stores, then remote "
                "verification from the transaction log.\n"
                "- A dedicated support channel from seven to seven plus an on-call "
                "number printed on the till card.\n"
                "- Legacy store ids corrected before the firmware visit."
            ),
            next_steps=(
                "Marcus sends the approved returns wording today. Mehak sends the "
                "list of four legacy store ids. Grace circulates written notes within "
                "the hour and books a fifteen-minute check-in for Monday."
            ),
        ),
        action_items=[
            SeedActionItem(
                "Circulate the written rollout notes to both teams",
                assignee="Grace Whitfield",
                due="2026-12-04",
                status="done",
            ),
            SeedActionItem(
                "Send the approved returns policy wording",
                assignee="Marcus Webb",
                due="2026-12-04",
                status="done",
                description="Two approved paragraphs replacing the current returns text.",
            ),
            SeedActionItem(
                "Send the legacy store id list to Northwind operations",
                assignee="Mehak Sharma",
                due="2026-12-07",
                status="open",
                description="Four sites whose store ids do not match the new numbering.",
            ),
            SeedActionItem(
                "Build the receipt template change",
                assignee="Mehak Sharma",
                due="2026-12-10",
                status="open",
                description="Blocked on the approved wording and on each store's firmware.",
            ),
            SeedActionItem(
                "Book the wave-one check-in for Monday",
                assignee="Grace Whitfield",
                due="2026-12-07",
                status="open",
                description="Fifteen minutes to confirm the first twenty-eight stores.",
            ),
        ],
    ),
    # ------------------------------------------------------------------ #
    SeedMeeting(
        key="standup-week48",
        title="Engineering Standup — Week 48",
        starts_at=datetime(2026, 12, 1, 9, 15),
        duration_minutes=15,
        description=(
            "Daily standup: retry queue progress, flaky mobile regression test, "
            "pipeline design doc and the upcoming vendor webhook change."
        ),
        participants=[
            SeedParticipant("Priya Nair", "priya.nair@firefliesclone.app", "Engineering Manager", "host"),
            SeedParticipant("Daniel Okafor", "daniel.okafor@firefliesclone.app", "Backend Engineer"),
            SeedParticipant("Sofia Almeida", "sofia.almeida@firefliesclone.app", "QA Engineer"),
            SeedParticipant("Rahul Verma", "rahul.verma@firefliesclone.app", "Platform Engineer"),
            SeedParticipant("Mehak Sharma", "mehak@firefliesclone.app", "Product Engineer"),
        ],
        topics=["standup", "blockers", "qa", "release"],
        summary=SeedSummary(
            content=(
                "Standup covered a blocked deploy caused by missing staging sandbox "
                "credentials, a mobile-only timing failure in the coupon regression "
                "test, and progress on the ingestion design document. The fixture "
                "restore script is now part of suite setup, which removed the Monday "
                "reset failures. The billing vendor ships a webhook change on Friday, "
                "so the team agreed to replay their test events against staging on "
                "Thursday to find any incompatibility first."
            ),
            key_points=(
                "- A blocked deploy was traced to missing staging sandbox credentials.\n"
                "- The fixture restore script is now part of suite setup, removing the "
                "Monday reset failures.\n"
                "- A mobile-only coupon test fails on toast timing.\n"
                "- The billing vendor ships a webhook change on Friday; test events "
                "replay on Thursday."
            ),
            decisions=(
                "- Fix the mobile coupon assertion by waiting for the toast animation "
                "instead of adding arbitrary sleeps.\n"
                "- Replay the vendor's test events in staging on Thursday, paired "
                "between Daniel and Sofia.\n"
                "- Add checkpointing to the metrics export job so it resumes rather "
                "than restarts."
            ),
            next_steps=(
                "Priya provides staging sandbox credentials within the hour and "
                "circulates the sprint review agenda tonight for Friday at four."
            ),
        ),
        action_items=[
            SeedActionItem(
                "Provide staging sandbox credentials",
                assignee="Priya Nair",
                due="2026-12-01",
                status="done",
            ),
            SeedActionItem(
                "Fix the mobile coupon toast timing assertion",
                assignee="Mehak Sharma",
                due="2026-12-02",
                status="open",
                description="Wait for the animation to settle before asserting.",
            ),
            SeedActionItem(
                "Replay vendor webhook test events in staging",
                assignee="Sofia Almeida",
                due="2026-12-03",
                status="open",
                description="Before the vendor's Friday webhook change lands.",
            ),
            SeedActionItem(
                "Add checkpointing to the metrics export job",
                assignee="Rahul Verma",
                due="2026-12-04",
                status="open",
                description="The job ran ninety minutes over on Thursday night.",
            ),
        ],
    ),
    # ------------------------------------------------------------------ #
    SeedMeeting(
        key="retro-atlas",
        title="Project Retrospective — Atlas Migration",
        starts_at=datetime(2026, 12, 5, 15, 0),
        duration_minutes=45,
        description=(
            "Retrospective on the Atlas cutover, which finished six days late: "
            "backfill scope, environment contention, communication and on-call load."
        ),
        participants=[
            SeedParticipant("Priya Nair", "priya.nair@firefliesclone.app", "Engineering Manager", "host"),
            SeedParticipant("Rahul Verma", "rahul.verma@firefliesclone.app", "Platform Engineer"),
            SeedParticipant("Daniel Okafor", "daniel.okafor@firefliesclone.app", "Backend Engineer"),
            SeedParticipant("Sofia Almeida", "sofia.almeida@firefliesclone.app", "QA Engineer"),
        ],
        topics=["retrospective", "migration", "process", "on-call"],
        summary=SeedSummary(
            content=(
                "The cutover succeeded with no lost writes and four hours of stale "
                "reporting data, and the rehearsed rollback took eleven minutes when "
                "needed on the Tuesday. The six-day slip came from an unplanned "
                "eleven-month historical backfill discovered in week three rather "
                "than from execution. Other themes were a shared staging environment "
                "that cost two teams a day each, schema changes learned about from "
                "failing tests, and nine days of continuous on-call for three people."
            ),
            key_points=(
                "- The cutover succeeded with no lost writes and four hours of stale "
                "reporting data.\n"
                "- The rehearsed rollback took eleven minutes; the project finished six "
                "days late.\n"
                "- The slip came from an unplanned eleven-month historical backfill.\n"
                "- Shared staging contention and nine days of on-call were the other "
                "main themes."
            ),
            decisions=(
                "- Migration plans must include a historical data inventory with row "
                "counts and a quality assessment before a date is committed.\n"
                "- Migration windows get a dedicated environment branch; the other "
                "team stays on the shared one.\n"
                "- Schema changes go in a written change log that is read at standup.\n"
                "- Named primary and secondary on call swap daily during cutovers."
            ),
            next_steps=(
                "Rahul turns the environment provisioning into a reusable template "
                "with a checklist. Sofia collects owners for each action. The daily "
                "four o'clock checkpoint stays; the two duplicate status meetings are "
                "removed."
            ),
        ),
        action_items=[
            SeedActionItem(
                "Add a historical data inventory section to migration plans",
                assignee="Priya Nair",
                due="2026-12-12",
                status="open",
                description="Row counts and a data quality assessment, required before committing a date.",
            ),
            SeedActionItem(
                "Provision a dedicated environment template for migrations",
                assignee="Rahul Verma",
                due="2026-12-12",
                status="in_progress",
                description="One extra instance for the duration of the window.",
            ),
            SeedActionItem(
                "Create the shared schema change log",
                assignee="Daniel Okafor",
                due="2026-12-09",
                status="open",
                description="Affected tables listed, read at standup.",
            ),
            SeedActionItem(
                "Define the primary and secondary on-call rotation",
                assignee="Priya Nair",
                due="2026-12-11",
                status="open",
                description="Daily swap during any cutover weekend.",
            ),
            SeedActionItem(
                "Remove the duplicate status meetings",
                assignee="Priya Nair",
                due="2026-12-08",
                status="done",
            ),
        ],
    ),
    # ------------------------------------------------------------------ #
    SeedMeeting(
        key="design-analytics",
        title="Design Review — Analytics Dashboard v2",
        starts_at=datetime(2026, 12, 8, 13, 0),
        duration_minutes=45,
        description=(
            "Review of dashboard v2 against time-to-first-insight: date range "
            "visibility, metric definitions, empty states and export."
        ),
        participants=[
            SeedParticipant("Tom Becker", "tom.becker@firefliesclone.app", "UX Designer", "host"),
            SeedParticipant("Ananya Rao", "ananya.rao@firefliesclone.app", "Product Manager"),
            SeedParticipant("Léa Martin", "lea.martin@firefliesclone.app", "Data Analyst"),
            SeedParticipant("Mehak Sharma", "mehak@firefliesclone.app", "Product Engineer"),
        ],
        topics=["analytics", "dashboard", "usability", "empty states"],
        summary=SeedSummary(
            content=(
                "Five of eight usability participants never found the date range "
                "control and three wrongly concluded the dashboard only shows seven "
                "days. Version two moves global controls directly above the chart with "
                "labelled preset chips, adds an explicit granularity control to protect "
                "the four-hundred-point rendering limit, and puts a plain-language "
                "definition on every metric title. The six-panel skeleton empty state "
                "is replaced by a single explanatory panel with a clearly muted "
                "example preview, and export moves beside the chart title."
            ),
            key_points=(
                "- Five of eight usability participants never found the date range "
                "control.\n"
                "- Three participants wrongly concluded the dashboard only shows seven "
                "days.\n"
                "- Version two moves global controls above the chart with labelled preset "
                "chips.\n"
                "- A single explanatory empty state replaces the six-panel skeleton."
            ),
            decisions=(
                "- Date range becomes a persistent labelled control with preset chips "
                "and a visible comparison period.\n"
                "- Granularity is explicit and defaults to the coarsest useful option "
                "for the selected range.\n"
                "- Every metric gets a one-sentence definition that matches the query "
                "exactly.\n"
                "- CSV and live-link export ship first; image export follows."
            ),
            next_steps=(
                "Léa delivers metric definitions and empty-state copy by Thursday. "
                "Ananya books five usability sessions the week after the build to "
                "verify the date range problem is actually gone."
            ),
        ),
        action_items=[
            SeedActionItem(
                "Write the plain-language metric definitions",
                assignee="Léa Martin",
                due="2026-12-10",
                status="in_progress",
                description="Must match the underlying queries exactly.",
            ),
            SeedActionItem(
                "Move the date range control above the chart",
                assignee="Mehak Sharma",
                due="2026-12-15",
                status="open",
                description="Persistent label, preset chips, visible comparison period.",
            ),
            SeedActionItem(
                "Design the single-panel empty state",
                assignee="Tom Becker",
                due="2026-12-10",
                status="open",
                description="One primary action plus a visibly muted example preview.",
            ),
            SeedActionItem(
                "Schedule five usability sessions",
                assignee="Ananya Rao",
                due="2026-12-17",
                status="open",
                description="Run the week after the build ships.",
            ),
            SeedActionItem(
                "Ship CSV and live-link export beside the chart title",
                assignee="Mehak Sharma",
                due="2026-12-15",
                status="open",
                description="Image export follows in a later release.",
            ),
        ],
    ),
    # ------------------------------------------------------------------ #
    SeedMeeting(
        key="interview-backend",
        title="Interview Discussion — Senior Backend Candidate",
        starts_at=datetime(2026, 12, 9, 10, 0),
        duration_minutes=60,
        description=(
            "Technical interview with a senior backend candidate: payments "
            "experience, incident handling, reconciliation and an ingestion scenario."
        ),
        participants=[
            SeedParticipant("Nina Kowalski", "nina.kowalski@firefliesclone.app", "Technical Recruiter", "host"),
            SeedParticipant("Priya Nair", "priya.nair@firefliesclone.app", "Engineering Manager"),
            SeedParticipant("Daniel Okafor", "daniel.okafor@firefliesclone.app", "Backend Engineer"),
            SeedParticipant(
                "Elena Petrova", "elena.petrova@example.com", "Senior Backend Engineer"
            ),
        ],
        topics=["hiring", "interview", "payments", "reconciliation"],
        summary=SeedSummary(
            content=(
                "The candidate described making a nightly settlement job resumable "
                "with checkpointed chunks, guarded against double payment using a "
                "deterministic business key with conflict counting. On the incident "
                "scenario she prioritised stopping the producer, capturing the "
                "affected window before cleanup, and classifying mismatches as missing "
                "or conflicting rather than dumping both tables. Her proposed "
                "addition to our ingestion plan — replaying a full sample day through "
                "the new path before production traffic — was accepted as a design "
                "step. Both interviewers found the answers well structured and "
                "specific."
            ),
            key_points=(
                "- The candidate made a nightly settlement job resumable with "
                "checkpointed chunks.\n"
                "- Double payments were guarded with a deterministic business key and "
                "conflict counting.\n"
                "- On the incident scenario she prioritised stopping the producer and "
                "preserving the affected window.\n"
                "- Her full-day replay proposal was accepted as a design step."
            ),
            decisions=(
                "- The candidate advances to the next stage pending written feedback.\n"
                "- A full-day replay test is added to the ingestion design document."
            ),
            next_steps=(
                "Priya and Daniel submit feedback forms by end of day. Nina relays "
                "the outcome to the candidate tomorrow afternoon and Priya sends the "
                "team-topology diagram."
            ),
        ),
        action_items=[
            SeedActionItem(
                "Submit the interview feedback forms",
                assignee="Priya Nair",
                due="2026-12-09",
                status="done",
                description="Both interviewers, by end of day.",
            ),
            SeedActionItem(
                "Send the architecture diagram to the candidate",
                assignee="Priya Nair",
                due="2026-12-10",
                status="open",
                description="Shows how platform teams and squads share ownership.",
            ),
            SeedActionItem(
                "Add the full-day replay step to the ingestion design",
                assignee="Daniel Okafor",
                due="2026-12-11",
                status="open",
                description="Store the comparison output as a build artifact.",
            ),
            SeedActionItem(
                "Relay the outcome to the candidate",
                assignee="Nina Kowalski",
                due="2026-12-10",
                status="open",
                description="Either way, tomorrow afternoon.",
            ),
        ],
    ),
]
