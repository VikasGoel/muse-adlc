# Test Skeletons — Traceability (story -> tests)

| Story | Contract tests | E2E / negative tests |
|---|---|---|
| PILOT-11 Register | 201 shape; 400 validation | duplicate email: no enumeration; weak password rejected |
| PILOT-12 Login/logout | 200 + cookie flags; 401 generic | rate limit 429; logout invalidates session |
| PILOT-13 Reset | 202 always; confirm 204/400 | token reuse fails; expired fails; sessions invalidated |
| PILOT-14 Roles | role from server only | client-supplied role ignored; user hitting admin view denied |
| PILOT-21 Create/read own | 201 owner=session user | ownerId in body ignored |
| PILOT-22 Update/delete own | 200/204 own | other user's task: GET/PATCH/DELETE all 404 |
| PILOT-23 List | pagination/filter/sort contract | cursor stability; limit bounds |
| PILOT-24 Admin view | admin list all | admin PATCH/DELETE other's task: 403 |
| PILOT-31 Audit log | events written | no passwords/tokens in log rows |
| PILOT-32 Health/logs | /health 200 | requestId present; PII scrubbed |
| PILOT-33 Release notes | n/a | notes match merged PRs; rollback note present |
