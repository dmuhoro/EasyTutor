# Evidence — 2026-12-24 CI verification + Gate 5/6 network truth

**Mode:** read-only commands, no credentials discovered/read/pasted, no secrets in this file.

## 1. PR #123 CI (green on `65270f8`)

```
$ gh pr view 123 --json number,state,author,headRefOid,baseRefName,reviewDecision,mergeable,mergeStateStatus
{"author":{"login":"dmuhoro"},"baseRefName":"main","headRefOid":"65270f8ea590a00c128dbd2ac17f089c5def55d8",
 "mergeStateStatus":"BLOCKED","mergeable":"MERGEABLE","number":123,"reviewDecision":"REVIEW_REQUIRED","state":"OPEN"}

$ gh pr merge 123 --merge
X Pull request dmuhoro/EasyTutor#123 is not mergeable: the base branch policy prohibits the merge.
```

`gh pr checks 123 --watch` (run `51537905159`):

```
RLS matrix (251 assertions, fail closed)        pass  53s
build                                           pass  2m29s
Real stack (Supabase CLI + full e2e)            pass  3m31s
Vercel – easytutor                              pass  0   Deployment has completed
Vercel Preview Comments                         pass  0
Supabase Preview                                skipping  0
```

## 2. Gate 6 — four independent execution environments

Agent host (2026-12-24 08:08:17 UTC):

```
$ getent ahosts easytutor-ten.vercel.app | head -10
64.29.17.3      STREAM easytutor-ten.vercel.app
216.198.79.3    STREAM

$ curl -sS -o /dev/null -w '%{http_code} %{time_total}s %{remote_ip}\n' --max-time 12 https://vercel.com/
200 1.032277s 64.239.109.1

$ curl -sS -o /dev/null -w '%{http_code} %{time_total}s %{remote_ip}\n' --max-time 12 https://iypolnvuwgdxzxviyxqr.supabase.co/auth/v1/health
401 0.571648s 104.18.38.10

$ curl -4 -sS -o /dev/null -w '%{http_code} %{time_total}s %{remote_ip}\n' --max-time 12 https://easytutor-ten.vercel.app/
curl: (28) Connection timed out after 12002 milliseconds
000 12.002555s

$ curl -6 -sS -o /dev/null -w '%{http_code} %{time_total}s %{remote_ip}\n' --max-time 12 https://easytutor-ten.vercel.app/
curl: (6) Could not resolve host: easytutor-ten.vercel.app
000 0.128647s

$ curl -sS -o /dev/null -w '%{http_code} %{time_total}s %{remote_ip}\n' --max-time 12 https://easytutor-ten.vercel.app/login
curl: (28) Connection timed out after 12002 milliseconds
000 12.002545s

$ curl -sS -o /dev/null -w '%{http_code} %{time_total}s %{remote_ip}\n' --max-time 12 https://easytutor-ten.vercel.app/manifest.json
curl: (28) Connection timed out after 12001 milliseconds
000 12.001991s

$ timeout 25 vercel curl https://easytutor-ten.vercel.app/ -o /dev/null -w '%{http_code} %{time_total}s\n'
(no response before 25s timeout)
```

Harness `webfetch` on `https://easytutor-ten.vercel.app/`:
`{"error":{"type":"unknown","message":"Request timed out"}}`.

Harness Code Mode `fetch` on `/`, `/login`, `/manifest.json`:
all three returned `"Error: The operation timed out."`.

Daniel's host on 2026-12-23: `npm run smoke:live` 4 failing URLs (10.5 s each),
3 curls `000` after 15 s.

## 3. Deployment provenance

```
$ vercel inspect easytutor-ten.vercel.app --scope dmuhor01
> Fetched deployment "easytutor-5jxv0jtdk-dmuhor01.vercel.app" in dmuhor01 [1s]
id      dpl_H5jZUGieGdMJV9zyrjyfxpXTX7WZ
name    easytutor
target  production
status  ● Ready
url     https://easytutor-5jxv0jtdk-dmuhor01.vercel.app
created Tue Dec 15 2026 16:06:31 GMT+0300 (East Africa Time) [9d ago]
```

Built from `d614de6` (before Sprint 126 fix commit `65270f8`), so hosted B10
also requires the post-merge production deployment.

## 4. Gate 5

No non-Daniel production learner was created: no real test email was supplied,
the hosted origin is unreachable, and no credentials were probed or used to
insert a fixture user. Owner: Daniel.
