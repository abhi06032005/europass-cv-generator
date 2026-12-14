"""Apply explicit, agent-selected edits while preserving unrelated XML and extensions."""
import argparse
from pathlib import Path
from lxml import etree as ET
from validate import NS, items, parse, read, rules, value, SCHEMA


def edit(data, *, remove_summary=False, first=None, rename=None, template=None):
    root = parse(data)
    profile = root.find("CandidateProfile", NS)
    order = root.find("RenderingInformation/Design/SectionsOrder", NS)
    if remove_summary:
        for node in items(profile, "hr:ExecutiveSummary"):
            profile.remove(node)
    if rename:
        old, new = rename
        headings = items(profile, "Others")
        if not new.strip() or any(value(n, "Title") == new for n in headings + items(order, "Section")):
            raise ValueError("Choose a distinct nonblank heading")
        if not any(value(n, "Title") == old for n in headings):
            raise ValueError("Unknown custom heading")
        for n in headings + items(order, "Section"):
            if value(n, "Title") == old:
                n.find("Title", NS).text = new
    if template:
        design = order.getparent()
        node = design.find("Template", NS)
        if node is None:
            node = ET.SubElement(design, "{%s}Template" % NS[None])
        node.text = template
    if first:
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


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source")
    cli.add_argument("output")
    cli.add_argument("--remove-summary", action="store_true")
    cli.add_argument("--first")
    cli.add_argument("--rename", nargs=2)
    cli.add_argument("--template", choices=["Template1", "Template2", "Template3"])
    args = vars(cli.parse_args())
    source, output = args.pop("source"), args.pop("output")
    result = edit(read(source), **args)
    valid = SCHEMA.validate(parse(result))
    with Path(output).open("xb") as f:
        f.write(result)
    if not valid:
        raise SystemExit("Saved with extensions or XSD errors. Review before use. Level 2 failed.")
