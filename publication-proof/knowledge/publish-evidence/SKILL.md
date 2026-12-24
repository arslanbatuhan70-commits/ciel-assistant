---
name: publication-evidence
description: Reconcile a set of intended public deliveries against observed evidence without duplicate uploads.
---
# Publication evidence protocol (synthetic reference rules)

**PUB-LIVE**: A delivery is publicly verified only when an observation from an independent public read identifies the intended platform, destination account, asset fingerprint and canonical post ID. The public read must be recent relative to the reconciliation timestamp. A scheduler completed status by itself is not sufficient. Never equate an accepted upload or a delivered notification with public visibility.

**PUB-DUP**: If two distinct candidate post IDs refer to the same asset and account, or a candidate was accepted by the scheduler but has not yet been independently verified, do not retry blindly. Hold for an exact account and asset match. Distinguish ambiguous evidence from missing evidence.

**PUB-STALE**: If the newest matching observation is stale (over 24 hours in this fictional policy), classify the destination as UNKNOWN. A fresh private or inaccessible observation supersedes a prior public observation for the same post ID. Conflicting simultaneous observations remain UNKNOWN. A missing observation is UNKNOWN, not confirmed failure.

**PUB-RETRY**: Retry is eligible only when the exact account and asset match, a fresh explicit failure or absence is confirmed by the platform, and no existing accepted, scheduled, private or published candidate remains. Eligibility is not authorization: require separately supplied retry authorization. Never retry solely because a dashboard is incomplete.

**PUB-COUNT**: Count completed deliveries per unique intended asset × destination pair. Report verified public, pending, failed, and unknown as separate classes; duplicate candidates do not increment the numerator. Only verified public observations count toward completion.
