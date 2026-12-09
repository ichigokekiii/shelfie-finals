#!/usr/bin/env python3
"""Builds SHELFIE-HANDBOOK-v2.pdf and SHELFIE-TEST-CASES.pdf. Needs pandoc and Google Chrome.

    python3 team-presentation/build-v2.py              build both PDFs
    python3 team-presentation/build-v2.py --run-tests  also run every automated test the pages cite

Two special lines work inside the Markdown sources:

    @code backend/routes/api.php :: some text on the first line :: 8
        copies 8 real lines from that file, starting at the first line containing the text.

    @test backend/tests/Feature/Api/AuthTest.php :: signs out the signed-in user
        prints the test name and the command that runs it.

The build stops if a file, text, test name or image cannot be found, so the PDFs
cannot quote code that does not exist.
"""
import os
import re
import shlex
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")

DOCUMENTS = [
    {
        "output": "SHELFIE-HANDBOOK-v2.pdf",
        "title": "Shelfie handbook, version 2",
        "subtitle": "What each role can do, and the code that does it",
        "sources": sorted((HERE / "handbook-v2").glob("*.md")),
    },
    {
        "output": "SHELFIE-TEST-CASES.pdf",
        "title": "Shelfie test cases",
        "subtitle": "Fifteen checks you can run yourself, in the browser and in the terminal",
        "sources": sorted((HERE / "test-cases").glob("*.md")),
    },
]

LANGUAGES = {".php": "php", ".jsx": "javascript", ".js": "javascript", ".json": "json",
             ".sh": "bash", ".css": "css", ".xml": "xml"}

errors = []
cited_tests = []


def code_block(spec):
    parts = [part.strip() for part in spec.split(" :: ")]
    if len(parts) != 3 or not parts[2].isdigit():
        errors.append(f"bad @code line: {spec}")
        return ""
    path, anchor, count = parts[0], parts[1], int(parts[2])
    if Path(path).name.startswith(".env"):
        errors.append(f"@code must never read an env file: {path}")
        return ""
    file = ROOT / path
    if not file.is_file():
        errors.append(f"@code file not found: {path}")
        return ""
    lines = file.read_text().splitlines()
    start = next((i for i, line in enumerate(lines) if anchor in line), None)
    if start is None:
        errors.append(f"@code text not found in {path}: {anchor}")
        return ""
    chunk = "\n".join(lines[start:start + count])
    language = LANGUAGES.get(file.suffix, "")
    attributes = f'.{language} .numberLines startFrom="{start + 1}"' if language else f'.numberLines startFrom="{start + 1}"'
    return f'::: excerpt\n<div class="codefile">{path}</div>\n\n~~~~ {{{attributes}}}\n{chunk}\n~~~~\n:::'


def test_block(spec):
    parts = [part.strip() for part in spec.split(" :: ", 1)]
    if len(parts) != 2:
        errors.append(f"bad @test line: {spec}")
        return ""
    path, name = parts
    file = ROOT / path
    if not file.is_file():
        errors.append(f"@test file not found: {path}")
        return ""
    source = file.read_text().replace("\\'", "'")
    if not any(quote + name + quote in source for quote in "'\"`"):
        errors.append(f"@test name not found in {path}: {name}")
        return ""
    folder, relative = path.split("/", 1)
    pattern = re.sub(r"([.\\+*?\[\]^$(){}|/])", r"\\\1", name)
    if folder == "backend":
        arguments = ["php", "artisan", "test", relative, f"--filter={pattern}"]
    else:
        arguments = ["npm", "run", "test", "--", "--run", relative, "-t", pattern]
    cited_tests.append((folder, name, arguments))
    command = shlex.join(arguments)
    return (f'::: excerpt\n<div class="codefile">{path}</div>\n\n**Test:** {name}\n\n'
            f"~~~~ bash\ncd {folder}\n{command}\n~~~~\n:::")


def expand(markdown):
    out = []
    for line in markdown.splitlines():
        if line.startswith("@code "):
            out.append(code_block(line[6:]))
        elif line.startswith("@test "):
            out.append(test_block(line[6:]))
        else:
            out.append(line)
    return "\n".join(out)


def check_images(markdown, source):
    targets = re.findall(r"!\[[^\]]*\]\(([^)\s]+)", markdown) + re.findall(r'<img[^>]+src="([^"]+)"', markdown)
    for target in targets:
        if not (HERE / target).is_file():
            errors.append(f"image not found in {source.name}: {target}")


def build(document, workdir):
    if not document["sources"]:
        errors.append(f"no Markdown sources for {document['output']}")
        return
    pieces = []
    for source in document["sources"]:
        text = source.read_text()
        check_images(text, source)
        pieces.append(expand(text))
    if errors:
        return
    markdown = workdir / "book.md"
    markdown.write_text("\n\n".join(pieces))
    html = workdir / "book.html"
    subprocess.run(
        ["pandoc", str(markdown), "--from", "markdown", "--standalone", "--toc", "--toc-depth=2",
         "--css", str(HERE / "handbook-v2" / "style.css"), "--embed-resources",
         "--resource-path", str(HERE),
         "--metadata", f"title={document['title']}",
         "--metadata", f"subtitle={document['subtitle']}", "-o", str(html)],
        check=True,
    )
    output = HERE / document["output"]
    subprocess.run(
        [CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
         f"--print-to-pdf={output}", html.as_uri()],
        check=True, capture_output=True,
    )
    print(f"Built {output.relative_to(ROOT)}")


def run_tests():
    failed = []
    unique = {(folder, tuple(arguments)): name for folder, name, arguments in cited_tests}
    for (folder, arguments), name in unique.items():
        result = subprocess.run(arguments, cwd=ROOT / folder, capture_output=True, text=True)
        output = re.sub(r"\x1b\[[0-9;]*m", "", result.stdout + result.stderr)
        # A filter that matches nothing can still exit 0, so require at least one pass.
        passed = result.returncode == 0 and re.search(r"[1-9]\d* passed|\"passed\":[1-9]", output)
        print(("PASS " if passed else "FAIL ") + f"{folder}: {name}")
        if not passed:
            failed.append(name)
            print(output[-1500:])
    print(f"{len(unique) - len(failed)} of {len(unique)} cited tests passed")
    return not failed


with tempfile.TemporaryDirectory() as temporary:
    for number, document in enumerate(DOCUMENTS):
        workdir = Path(temporary) / str(number)
        workdir.mkdir()
        build(document, workdir)

if errors:
    print("\n".join(errors))
    sys.exit(1)

if "--run-tests" in sys.argv and not run_tests():
    sys.exit(1)
