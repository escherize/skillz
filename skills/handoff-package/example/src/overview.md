# Export API limits

**The work is two small PRs. Each makes `POST /api/export` refuse a request that it accepts today and cannot serve.** The choices are proposals, with alternatives and reasons, in [Decisions and proposals](#choices).

{{diagram:items "Both items change the same endpoint and are independent of each other."}}

## Terms

- **Export:** a file of query results that the endpoint writes and returns.

## Why

An export of more than the row limit fails after minutes of work. A 400 at the request tells the caller at once.

## Order

Either item first; neither depends on the other.

## How the facts were established

- **[measured]**: observed over HTTP on Jan 4, 2027.
- **[read]**: read in the code at `1a2b3c4`.
- **[inferred]**: follows from the code; nothing ran it.
