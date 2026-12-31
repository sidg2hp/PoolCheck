# Release and rollback

Follow the browser installation and verification steps in README.md. The public payload is dist only. Review all changes and the evidence date before tagging.

1. Push main and verify the successful check on the exact revision. Create the corresponding annotated version tag on that SHA and push it.
2. Run the PoolCheck release workflow on main with that tag as input. The workflow verifies the tag, reruns checks and deploys only the tested dist artifact. Check the published commit against the tag.
3. Fetch the site ZIP without authentication. Compare it byte for byte with the local build and verify SHA256SUMS. Attach that verified ZIP and checksum to the GitHub release. Smoke-test the sample, comparison, evidence and release links signed out.

## Rollback

Disable Pages in repository settings if a privacy issue requires immediate withdrawal. Preserve the failing run ID and avoid collecting user records. The v0.4.0 rollback rehearsal rebuilt the tagged source in isolation with the original ZIP digest and passed the extracted workflow. It did not change production.

For later releases, identify the last known good tag, check out its files on a repair branch from main and review the restoration diff. Keep the history intact. Issue a fresh patch version with updated release links, run all checks and deploy it from main through the same gate. Never move published tags. Recheck the signed-out workflow and checksum before announcing recovery.
