"""Tests for build.mjs: build the example package, and check that the build refuses bad input.

Run: python3 -m unittest test_build   (needs node, npx, and `npm ci` in this folder)
"""
import json
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
READY = shutil.which("node") and shutil.which("npx") and (HERE / "node_modules" / "marked").exists()


def build(workdir):
    return subprocess.run(["node", str(HERE / "build.mjs"), str(workdir / "handoff.json")],
                          capture_output=True, text=True)


@unittest.skipUnless(READY, "needs node, npx and npm ci")
class BuildTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.work = self.tmp / "example"
        shutil.copytree(HERE / "example", self.work, ignore=shutil.ignore_patterns("dist"))

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def edit(self, rel, old, new):
        p = self.work / rel
        text = p.read_text()
        self.assertIn(old, text)
        p.write_text(text.replace(old, new, 1))

    def test_example_builds(self):
        r = build(self.work)
        self.assertEqual(r.returncode, 0, r.stderr)
        page = (self.work / "dist" / "index.html").read_text()
        md = (self.work / "dist" / "handoff.md").read_text()
        # A short link resolves to the one section whose heading starts with it.
        self.assertIn('href="#items--item-2-refuse-an-unknown-format"', page)
        self.assertNotIn('href="#item-2"', page)
        # Both themes of the diagram are inline; the Markdown carries its reladraw source.
        self.assertEqual(len(re.findall(r'<svg class="rd-svg rd-(?:light|dark)"', page)), 2)
        self.assertIn("```reladraw\nnode api", md)
        # Every copy starts with the header; handoff.md is the "Copy everything" text.
        store = json.loads(re.search(r"var COPY = (\{.*?\});\n", page).group(1))
        header = json.loads((self.work / "handoff.json").read_text())["copy_header"]
        self.assertTrue(all(v.startswith(header) for v in store.values()))
        self.assertEqual(store["all"], md)
        self.assertIn("items--item-1-refuse-a-row-limit-above-the-maximum", store)

    def test_link_to_no_section_fails(self):
        self.edit("src/items.md", "(#item-2)", "(#item-9)")
        r = build(self.work)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("link #item-9 matches 0 sections", r.stderr)

    def test_ambiguous_link_fails(self):
        self.edit("src/items.md", "(#item-2)", "(#item)")
        r = build(self.work)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("link #item matches 2 sections", r.stderr)

    def test_local_path_fails(self):
        self.edit("src/gaps.md", "skip the handler", "skip the handler (/Users/someone/notes.md)")
        r = build(self.work)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('"/Users/"', r.stderr)

    def test_diagram_used_twice_fails(self):
        self.edit("src/gaps.md", "[read]", '[read]\n\n{{diagram:items "Again."}}')
        r = build(self.work)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("diagram items appears twice", r.stderr)


if __name__ == "__main__":
    unittest.main()
