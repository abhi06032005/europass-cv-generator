"""Apply explicit, agent-selected edits while preserving unrelated XML and extensions."""
import argparse
import os
from pathlib import Path
from tempfile import NamedTemporaryFile
from lxml import etree as ET
from validate import NS, items, parse, read, rules, value, SCHEMA, heading, RESERVED, TEMPLATES


def edit(data, *, remove_summary=False, first=None, rename=None, template=None):
    root = parse(data)
    profile = root.find("CandidateProfile", NS)
    order = root.find("RenderingInformation/Design/SectionsOrder", NS)
    if remove_summary:
        for node in items(profile, "hr:ExecutiveSummary"):
            profile.remove(node)
    if rename:
        old, new = map(heading, rename)
        headings = items(profile, "Others")
        if not new or new in RESERVED or any(value(n, "Title") == new for n in headings + items(order, "Section")):
            raise ValueError("Choose a distinct nonblank heading")
        if not any(value(n, "Title") == old for n in headings):
            raise ValueError("Unknown custom heading")
        for n in headings + items(order, "Section"):
            if value(n, "Title") == old:
                n.find("Title", NS).text = new
    if template:
        if template not in TEMPLATES:
            raise ValueError("Use Template1, Template2 or Template3")
        design = order.getparent()
        node = design.find("Template", NS)
        if node is None:
            node = ET.Element("{%s}Template" % NS[None])
            design.insert(0, node)
        node.text = template
    if first:
        first = heading(first)
        matches = [n for n in items(order, "Section") if value(n, "Title") == first]
        if len(matches) != 1:
            raise ValueError("Expected a unique rendering heading")
        order.insert(0, matches[0])
        custom = items(profile, "Others")
        if custom:
            start = profile.index(custom[0])
            for n in reversed(custom):
                if value(n, "Title") == first:
                    profile.insert(start, n)
    issues = rules(root)
    if issues:
        raise ValueError(", ".join(issues))
    return ET.tostring(root.getroottree(), encoding="UTF-8", xml_declaration=True, standalone=True)

def save_new(output, data):
    # A same-directory exclusive link publishes a fully written file without replacing the original.
    target = Path(output)
    with NamedTemporaryFile(dir=target.parent, delete=False) as file:
        tmp = Path(file.name)
        try:
            with file:
                file.write(data)
                file.flush()
                os.fsync(file.fileno())
            os.link(tmp, target)
        finally:
            tmp.unlink(missing_ok=True)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source")
    cli.add_argument("output")
    cli.add_argument("--remove-summary", action="store_true")
    cli.add_argument("--first")
    cli.add_argument("--rename", nargs=2)
    cli.add_argument("--template", choices=TEMPLATES)
    cli.add_argument("--keep-unverified", action="store_true",
                     help="Save an edit with unresolved XSD errors for manual review (not import-ready)")
    args = vars(cli.parse_args())
    source, output = args.pop("source"), args.pop("output")
    keep = args.pop("keep_unverified")
    try:
        result = edit(read(source), **args)
        valid = SCHEMA.validate(parse(result))
        if not valid and not keep:
            raise ValueError("Level 2 XSD failed; nothing was written. Review extensions or use --keep-unverified for review only.")
        save_new(output, result)
        print("Saved new XML." if valid else "Saved for manual review only: Level 2 XSD did not pass.")
    except (ValueError, OSError) as error:
        cli.exit(1, f"Edit failed: {error}\n")
