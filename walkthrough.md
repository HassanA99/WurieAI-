# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Unverified Email Admin Promotion | `src/db/users.ts` | 23 | Operator email domain/allowlist matching granted admin privileges without verifying `email_verified === true` on the Firebase ID token. | High | Fixed | Updated `isLabOperatorEmail`, `getOrCreateUser`, and `requireAdmin` (`src/middleware/auth.ts:178-183`) to require `decoded.email_verified === true` before matching operator domains or `ADMIN_EMAILS`. |
| Unthrottled Public AI Sandbox & Pilot Intake | `src/middleware/auth.ts` | 209 | Anonymous `web_sandbox` API callers and public `POST /api/pilot-requests` submissions had no per-IP sliding-window rate limits, allowing unbounded AI API spend or database flooding. | High | Fixed | Added bounded sliding-window rate limiters (`12 req/min` and `45 req/hr` per IP on public sandbox endpoints; `20/120/300 req/min` aligned with plan tiers; `5 req/15 min` on `POST /api/pilot-requests`), plus skipped DB `doc_extractions` persistence for unauthenticated callers (`server.ts:965`). |
| Missing File Type & Payload Size Bounds | `server.ts` | 88 | All routes shared a global `12mb` JSON body parser, and multimodal endpoints accepted unbounded prompts, arbitrary MIME types (including SVG), and unvalidated base64 strings. | Medium | Fixed | Scoped `10mb` JSON parsing strictly to multimodal routes (`256kb` elsewhere), enforced MIME allowlists on server (`server.ts:41-66`) and client (`PlaygroundPage.tsx:505`), bounded prompt/history/field lengths, and capped active API keys to 10 per user. |
| Worker Endpoint Secret Verification | `workers/modal_wurie.py` | 37 | Modal worker endpoints lacked `WURIE_WORKER_SECRET` authorization checks and token/audio bounds; Hugging Face worker used non-constant-time secret comparison. | Medium | Fixed | Added constant-time `hmac.compare_digest` bearer checks (`WURIE_WORKER_SECRET`), `10 MB` audio byte limits, and `max_new_tokens` clamping across `workers/modal_wurie.py` and `workers/hf_space/app.py`. |
| Prompt Metadata Injection Hygiene | `server/ai.ts` | 69 | Caller-supplied `language`, `languageHint`, `documentHint`, and filenames were interpolated directly into system/task prompt strings without newline or control-character stripping. | Medium | Fixed | Added `sanitizePromptTag` (`server/ai.ts:69-79`) to strip newlines, backticks, angle brackets, and enforce strict length limits before building model instructions. |
| Dependency Audit Review | `package.json` | 25 | `bun audit` flagged transitive `@grpc/grpc-js` (`<1.13.6` via unused `@firebase/firestore-compat`) and dev-only `esbuild` (`<=0.24.2` via `drizzle-kit` CLI). Direct `esbuild` (`0.25.12`) and `firebase-admin` `@grpc/grpc-js` (`1.14.7`) are patched. | Low | Fixed | Verified neither vulnerable transitive path is used at runtime (Firestore is not loaded by the client or server; `drizzle-kit` is CLI-only) and confirmed runtime dependencies resolve to patched versions. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server/ai.ts`, `src/db/index.ts` | `GEMINI_API_KEY`, `WURIE_WORKER_SECRET`, `HF_API_TOKEN`, and Cloud SQL credentials are read strictly from server `process.env` and never bundled into client code. |
| API Key Storage | `src/db/repository.ts` | Developer API keys (`wurie_sk_live_*`) are SHA-256 hashed via `hashSecret` before storage; raw secrets are returned once at minting and never stored in plaintext. |
| Database Queries | `src/db/repository.ts`, `src/db/users.ts` | All PostgreSQL queries use Drizzle ORM parameterized bindings (`eq`, `and`, `inArray`) with resource ownership checks (`eq(..., userUid)`). |
| Safe Text Rendering | `src/components/MarkdownText.tsx` | Assistant responses render exclusively through React JSX text nodes without `dangerouslySetInnerHTML`, `innerHTML`, or clickable `javascript:` URL links. |
| Security Headers & Proxy Trust | `server.ts` | Express disables `x-powered-by`, trusts a single proxy hop (`trust proxy: 1`) for accurate client IP rate limiting, and sets `X-Content-Type-Options: nosniff` and `Referrer-Policy` without blocking preview iframes. |

## PoC Verification

### Unverified Email Operator Escalation Check
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Email Verification on Role Assignment |
| Impact | High |
| Affected File | `src/middleware/auth.ts:178` & `src/db/users.ts:23` |
| Test Scenario | A signed Firebase ID token with `email: "ops@wurieai.com"` and `email_verified: false` is sent to `GET /api/admin/pilot-requests`. |

#### How It Was Fixed
Both `isLabOperatorEmail` (`src/db/users.ts:23-31`) and `requireAdmin` (`src/middleware/auth.ts:178-183`) now require `decoded.email_verified === true` before granting operator privileges.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request reaches `requireAdmin` at `src/middleware/auth.ts:155` with a Bearer Firebase ID token where `email_verified` is `false`. | Token signature verified |
| 2 | `verifyAndSyncFirebaseUser` passes `emailVerified: decoded.email_verified === true` (`false`) to `getOrCreateUser` (`src/db/users.ts:56`), where `isLabOperatorEmail` immediately returns `false`. User is stored as `role: "member"`. | Admin role denied |
| 3 | `requireAdmin` evaluates `isAllowed` at `src/middleware/auth.ts:179-182`; both `userRow?.role === "admin"` and `emailVerified` evaluate to `false` and the middleware returns `403`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - An unverified account matching an operator domain or `ADMIN_EMAILS` cannot acquire admin privileges or access `GET /api/admin/pilot-requests`.

---

### Public Sandbox Rate Limit & Unsupported Upload Check
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unthrottled Public Endpoints & Arbitrary Attachment Type |
| Impact | High |
| Affected File | `src/middleware/auth.ts:209` & `server.ts:915` |
| Test Scenario | Burst of >12 unauthenticated requests per minute to `/api/v1/audio/speech`, or submitting an `image/svg+xml` payload to `POST /api/v1/documents/extract`. |

#### How It Was Fixed
`resolveApiCaller` enforces per-IP sliding-window limits (`12 req/min`, `45 req/hr`) for `web_sandbox` callers, while `/api/v1/documents/extract` and `/api/v1/chat/completions` validate `mimeType` against `ALLOWED_ATTACHMENT_MIMES` and verify base64 payload format/bounds before invoking model inference.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated `POST /api/v1/documents/extract` with `fileAttachment.mimeType: "image/svg+xml"` enters `resolveApiCaller` (`src/middleware/auth.ts:204`). | Rate limit headers set; 12/min checked |
| 2 | Request enters handler at `server.ts:916`, where `ALLOWED_ATTACHMENT_MIMES.has("image/svg+xml")` evaluates to `false` and returns HTTP `400` before `extractStructuredDocument` or DB writes run. | Unsupported MIME blocked |
| 3 | When >12 anonymous calls arrive from the same IP within 60s, `checkSlidingWindowLimit` (`src/middleware/auth.ts:215`) returns `allowed: false` and terminates with HTTP `429` + `Retry-After`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Public sandbox endpoints reject unsupported file types immediately and throttle burst traffic while keeping interactive homepage previews functional.
