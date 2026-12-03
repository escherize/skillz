# Decisions and proposals

**One decision constrains this work; the rest are proposals made while scoping it, which the reader may change.**

## Decisions that constrain the work

### Requests that cannot succeed get a 400 at the request

- **Source:** the platform team, thread "export failures", Jan 3, 2027 (link).
- **Ruling:** "if we know a request will fail, the API refuses it."

## Proposed choices

### The checks go in the handler, not the worker

- **Proposed:** check in the HTTP handler ([item 1](#item-1)).
- **Alternatives:** check in the worker.
- **Why:** the worker also runs scheduled exports, which would start to fail.
