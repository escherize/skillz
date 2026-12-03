# The work items

**Each item is one PR on `POST /api/export`.** Both check only the request; neither changes stored data.

## Item 1. Refuse a row limit above the maximum

**Endpoints:** `POST /api/export`. **Code:** `src/export/api.py`.

**Today.** The endpoint accepts any `limit` (`api.py:40`). [read] An export of 2,000,000 rows fails after 6 minutes. [measured]

**User story.** An analyst asks for 2,000,000 rows and waits 6 minutes for an error. After the change, the request returns 400 at once and names the maximum.

**Change.** Check `limit` against `MAX_ROWS` in the handler. Not in the worker: the worker also serves scheduled exports, which [item 2](#item-2) leaves alone.

**Tests.**
- `limit` above the maximum: 400, and no job starts.
- `limit` at the maximum: 200.

**Open questions.** None.

## Item 2. Refuse an unknown format

**Endpoints:** `POST /api/export`. **Code:** `src/export/api.py`.

**Today.** The endpoint accepts an unknown `format`, and the job fails in the worker (`worker.py:88`). [read]

**User story.** A script sends `format: xlsx2` and gets a job id; the job fails later. After the change: 400 with the list of formats.

**Change.** Validate `format` in the request schema.

**Tests.**
- `format: xlsx2`: 400.

**Open questions.**
1. Should the error list every format, or only the common ones?
