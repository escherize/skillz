---
name: handoff-package
description: 'Hand planned work to another engineer, or to their agent, as one package: a tabbed page and one Markdown file with the same text, published together, with every section copyable as Markdown that stands alone. Each work item (such as a PR) gets the code involved, a user story, the change, its tests and its open questions; the choices (the decisions that constrain the work, then the proposals behind the plan), the gaps and the evidence each get a tab. Use when your superior asks to write up a plan, a set of PRs or a scope for someone else to build or assign, says "handoff" or "package this up for X", or wants it written so another agent can pick it up.'
---

# Handoff package

Terms:
- **Package**: a folder with `index.html` (the page, one tab per source file) and `handoff.md` (every tab as one Markdown file, diagrams as reladraw source). Both are published together.
- **Work item**: one unit that someone builds, reviews and merges on its own, such as a PR.
- **Decision, proposal, open question**: the three kinds of choice in the `design-doc` skill, section "Decisions, proposals and open questions". Read that section before writing.

The reader is an engineer who did not see the session, and who will build the work or assign it. A section may be all that the reader gives to an agent, so every section must stand alone when copied. The build starts every copy with `copy_header`, a key of `handoff.json` (below).

Follow `design-doc` (order, choices, evidence labels), `concise-prose`, and `diagrams`.

## Decisions are not proposals

- **The answers that your superior gave to your questions while you scoped the work are proposals.** The reader may change them. Never write "decided", "settled", "agreed", "final" or "all decisions are made" about them. Their section is "Proposed choices", in the Choices tab. Each entry gives **Proposed:**, **Alternatives:** and **Why:**, and links the work items that it shapes.
- **Real decisions constrain the work.** A team's ruling in a thread, an agreed specification, an owner's answer. The reader cannot change them alone. For each decision, give its source (who, where, when, a link) and quote it. List the decisions in their own section, before the proposals. When there are none, leave the section out; do not promote a proposal to fill it.
- **A choice that you suggested and your superior did not confirm** is neither. Ask your superior before the build, or mark the choice as your suggestion.
- **Each open question** names who must answer it. Put a question for an owner (it blocks the work or carries a risk) first, apart from the questions that the builder of an item can settle.

## Tabs

Adapt the names to the work; keep the roles.

1. **Overview.** A bold first sentence: how many work items, and what they do. One bullet per group of items. A diagram of the items and the order constraints between them. Then `## Terms` (each term a reader needs), `## Why`, `## Order`, `## What this leaves out` (marked as proposed scope), and how the facts were established (the evidence labels).
2. **One tab per larger design**, when an item needs more than a card: what exists today, why that is not enough, how the design works, then the item itself.
3. **Work items** (`"cards": true`). First the rules that hold for every item. Then one `## Item N. <what it does>` section per item, with these parts, in this order:
   - `**Endpoints:**` (or the repository, module, command) and `**Code:**` (the files).
   - `**Today.**` What happens now, with `file:line` at the pinned commit and an evidence label.
   - `**User story.**` A role, the steps they take, what they see today, and what they see after the change.
   - `**Change.**` What to change and where, and why there and not elsewhere. The alternative that is not proposed, and why it is not.
   - `**Tests.**` Each is a test that fails before the change and passes after it: give the request and the expected result.
   - `**Open questions.**` Numbered, or "None."
4. **Choices.** The decisions that constrain the work (with sources), then the proposed choices.
5. **Gaps and open questions.** The question for an owner first. Then the known gaps, as a table (the problem; whether the delivered work detects it; which item covers it), the problems found that no item covers, and the open questions of every item, collected.
6. **Evidence.** For each label: what it covers, when and on which build or commit, and whether it still holds at the pinned commit. What was not run. The history used (PRs, documents).

## Steps

0. **Gather.** Read the plan, the research reports, the answers on a decision page and the threads in full. Sort every choice into decision (with its source), proposal or open question. Check the key `file:line` citations against the pinned commit: a citation in a research report can be wrong at that commit.
1. **Write the sources**, one Markdown file per tab, in a folder such as `<workdir>/handoff/src/`. Use one name per concept across the whole package (name the main tool once and keep that name).
   - **Diagrams:** `diagrams/<name>.reladraw`, placed by a line that holds only `{{diagram:<name> "<caption>"}}`. The caption states the diagram's point. Place each diagram once.
   - **Links:** `[item 4](#item-4)` links the section whose heading starts with "Item 4." in any tab; `#<tab id>` links a tab. The build fails on a link that matches no section, or more than one.
2. **Write `handoff.json`** beside the sources (keys below).
3. **Build.** Once per clone: `npm ci --prefix <this skill's folder>`. Then `node <this skill's folder>/build.mjs <workdir>/handoff/handoff.json`. The build fails on a missing file, a broken link, two sections with one id, a diagram that does not render, or a local path (`/Users/`, `/home/`, `scratch/`) in the page.
4. **Check.** Read `<out>/handoff.md` in full: it holds the page's whole text. Search it for "decided", "settled", "agreed", "final" and check each use.
5. **Publish** only when your superior says so. Publish `index.html` as an Artifact, with `handoff.md` as a file beside it. Give your superior the page URL, and the `handoff.md` URL for an agent.
6. **Keep the sources.** Leave the plan, the research reports and any decision page where they are: the package does not replace them.

## `handoff.json`

| Key | Meaning |
|---|---|
| `title` | The masthead title. |
| `page_title` | The browser tab title, 2 to 4 words (default: `title`). |
| `eyebrow` | Short strings above the title: "Handoff · <date>", the repository and commit. |
| `lede` | HTML, two or three sentences under the title: what the work is, that its choices are proposals, that each section has a Copy button. |
| `tally` | Optional pills: `{"text", "kind"}`, kind `new` (green), `warn` (amber) or none. |
| `copy_header` | Markdown that starts every copy: the package's title and date, the pinned commit, and the evidence labels with their meaning. |
| `tabs` | `{"id", "file", "label", "cards"}` per tab, in order. `cards: true` draws each `##` section as a card. |
| `diagrams` | The folder of `.reladraw` files (default `diagrams`). |
| `out` | The output folder (default `dist`). |
| `forbidden` | Strings the page must not contain (default `["/Users/", "/home/", "scratch/"]`). |

`example/` holds a small package that builds; start from it.

## What the page does

- A table of contents per tab. A `#<tab>--<section>` URL opens that section.
- A Copy button on every `##` section, "Copy this tab", and "Copy everything" (the same text as `handoff.md`). Each copies Markdown, in which a diagram becomes its caption and its reladraw source. A Copy button on every code block.
- Light and dark themes, phone width. The only external resource is the Google Fonts stylesheet.

## Tests

`python3 -m unittest test_build` in this folder (needs node, npx and `npm ci` first).
