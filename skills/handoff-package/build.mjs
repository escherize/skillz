// Build a handoff package: <out>/index.html (tabbed page) and <out>/handoff.md (the same text, one Markdown file).
// Usage: node build.mjs path/to/handoff.json
// Paths in the config are relative to the config file. SKILL.md documents the config and the Markdown conventions.
import { readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = dirname(realpathSync(fileURLToPath(import.meta.url)));
const RENDERER = join(SKILL, "..", "diagrams", "reladraw_themes.py");
const fail = (msg) => { console.error(`build.mjs: ${msg}`); process.exit(1); };

let marked;
try { ({ marked } = await import("marked")); }
catch { fail(`marked is not installed; run: npm ci --prefix ${SKILL}`); }

const cfgPath = process.argv[2] || fail("usage: node build.mjs path/to/handoff.json");
const base = dirname(resolve(cfgPath));
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
for (const k of ["title", "lede", "copy_header", "tabs"]) if (!cfg[k]) fail(`handoff.json needs "${k}"`);
const at = (p) => join(base, p);
const diagramDir = cfg.diagrams || "diagrams";
const outDir = at(cfg.out || "dist");
const forbidden = cfg.forbidden || ["/Users/", "/home/", "scratch/"];

const DIAGRAM = /\{\{diagram:([a-z0-9-]+) "([^"]*)"\}\}/g;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slug = (s) => s.toLowerCase().replace(/<[^>]+>/g, "").replace(/[`*]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const read = (p) => existsSync(at(p)) ? readFileSync(at(p), "utf8") : fail(`${p} is missing`);

// Both themes of one diagram, from the renderer the other page builders share.
const svgs = {};
function diagramHtml(name) {
  if (svgs[name]) fail(`diagram ${name} appears twice; ids must be unique on the page`);
  const file = at(join(diagramDir, `${name}.reladraw`));
  if (!existsSync(file)) fail(`diagram ${name}: ${join(diagramDir, name)}.reladraw is missing`);
  try { svgs[name] = execFileSync("python3", [RENDERER, file, "--key", `dg-${name}`], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
  catch (e) { fail(`diagram ${name}: ${(e.stderr || e.message).trim()}`); }
  return svgs[name];
}
const RELADRAW_CSS = execFileSync("python3", [RENDERER, "--css"], { encoding: "utf8" });

// Markdown for copying: a diagram becomes its caption and reladraw source, which an agent can read.
const copyMarkdown = (md) => md.replace(DIAGRAM, (_, name, caption) =>
  `*Diagram: ${caption}*\n\n\`\`\`reladraw\n${readFileSync(at(join(diagramDir, `${name}.reladraw`)), "utf8").trim()}\n\`\`\``);

const renderMarkdown = (md) => marked.parse(md.replace(DIAGRAM, (_, name, caption) =>
  `\n<figure class="dg"><div class="dg-wrap">${diagramHtml(name)}</div><figcaption>${esc(caption)}</figcaption></figure>\n`), { gfm: true });

// The part before the first "## ", then one part per "## " section; "## " inside a code fence does not count.
function splitSections(md) {
  const parts = [];
  let cur = { heading: null, lines: [] }, fence = false;
  for (const line of md.split("\n")) {
    if (/^```/.test(line)) fence = !fence;
    if (!fence && /^## /.test(line)) { parts.push(cur); cur = { heading: line.slice(3).trim(), lines: [line] }; }
    else cur.lines.push(line);
  }
  parts.push(cur);
  return parts.map((p) => ({ heading: p.heading, md: p.lines.join("\n").trim() }));
}

// Link targets: a tab id, a full section id ("<tab>--<heading slug>"), or a short name that starts exactly one
// section's heading slug in any tab ("#item-4" names "## Item 4. Refuse ...").
const tabIds = cfg.tabs.map((t) => t.id);
const sources = Object.fromEntries(cfg.tabs.map((t) => [t.id, read(t.file)]));
const sectionIds = cfg.tabs.flatMap((t) => splitSections(sources[t.id]).slice(1).map((s) => `${t.id}--${slug(s.heading)}`));
for (const id of sectionIds) if (sectionIds.indexOf(id) !== sectionIds.lastIndexOf(id)) fail(`two sections have the id ${id}; rename one heading`);
function resolveLinks(html, where) {
  return html.replace(/href="#([^"]+)"/g, (m, target) => {
    if (tabIds.includes(target) || sectionIds.includes(target)) return m;
    const hits = sectionIds.filter((x) => x.split("--")[1] === target || x.split("--")[1].startsWith(`${target}-`));
    if (hits.length !== 1) fail(`${where}: link #${target} matches ${hits.length} sections${hits.length ? ": " + hits.join(", ") : ""}`);
    return `href="#${hits[0]}"`;
  });
}

const header = cfg.copy_header.trim() + "\n\n";
const copy = {};
const all = [];
const tabsHtml = [];
for (const tab of cfg.tabs) {
  const md = sources[tab.id];
  all.push(copyMarkdown(md));
  copy[`tab-${tab.id}`] = header + copyMarkdown(md);
  const [intro, ...sections] = splitSections(md);
  let body = `<div class="intro">${renderMarkdown(intro.md)}</div>`;
  const toc = [];
  for (const s of sections) {
    const id = `${tab.id}--${slug(s.heading)}`;
    copy[id] = header + copyMarkdown(s.md);
    toc.push(`<li><a href="#${id}">${marked.parseInline(s.heading)}</a></li>`);
    body += `<section class="sec${tab.cards ? " card" : ""}" id="${id}">
  <div class="sec-head"><h2>${marked.parseInline(s.heading)}</h2>
  <button class="copy" type="button" data-copy="${id}" title="Copy this section as Markdown">Copy</button></div>
  ${renderMarkdown(s.md.replace(/^## .*\n?/, ""))}</section>`;
  }
  const tocHtml = toc.length ? `<nav class="toc" aria-label="On this tab"><h3>On this tab</h3><ol>${toc.join("")}</ol></nav>` : "";
  tabsHtml.push({ ...tab, html: resolveLinks(`<div class="layout${toc.length ? "" : " no-toc"}"><aside>${tocHtml}</aside><main class="doc">${body}</main></div>`, tab.file) });
}
copy.all = header + all.join("\n\n---\n\n");

const tally = (cfg.tally || []).map((t) => `<span${t.kind ? ` class="t-${esc(t.kind)}"` : ""}>${esc(t.text)}</span>`).join("");
const page = readFileSync(join(SKILL, "template.html"), "utf8")
  .replace("<!--PAGE_TITLE-->", esc(cfg.page_title || cfg.title))
  .replace("<!--EYEBROW-->", (cfg.eyebrow || []).map((e) => `<span>${esc(e)}</span>`).join(""))
  .replace("<!--TITLE-->", esc(cfg.title))
  .replace("<!--LEDE-->", cfg.lede)
  .replace("<!--TALLY-->", tally ? `<div class="tally">${tally}</div>` : "")
  .replace("/*RELADRAW_CSS*/", RELADRAW_CSS)
  .replace("<!--TABS-->", tabsHtml.map((t, i) => `<button class="tab" role="tab" id="tab-${t.id}" aria-controls="view-${t.id}" aria-selected="${i === 0}" data-tab="${t.id}">${esc(t.label)}</button>`).join(""))
  .replace("<!--VIEWS-->", tabsHtml.map((t, i) => `<section class="view" role="tabpanel" id="view-${t.id}" aria-labelledby="tab-${t.id}"${i === 0 ? "" : " hidden"}>${t.html}</section>`).join(""))
  .replace("/*COPY_STORE*/null", JSON.stringify(copy).replace(/</g, "\\u003c"));

for (const f of forbidden) {
  if (page.includes(f)) fail(`the page contains ${JSON.stringify(f)}; cite the repository path at a commit instead of a local path`);
}
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "index.html"), page);
writeFileSync(join(outDir, "handoff.md"), copy.all);
console.log(`${join(cfg.out || "dist", "index.html")}: tabs: ${cfg.tabs.length}, sections: ${sectionIds.length}, diagrams: ${Object.keys(svgs).length}`);
