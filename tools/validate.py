"""Offline Candidate checks based on europass-cv by Stefano Zeppieri, CC BY 4.0. See NOTICE.md."""
import argparse
import re
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit
from unicodedata import normalize

from lxml import etree as ET

ROOT = Path(__file__).resolve().parents[1]
MAX = 2 * 1024 * 1024
NS = {None: "http://www.europass.eu/1.0", "hr": "http://www.hr-xml.org/3",
      "oa": "http://www.openapplications.org/oagis/9", "e": "http://www.europass_eures.eu/1.0"}
LANG = "en bg hr cs da nl et fi fr de el hu is ga it lv lt mk mt no pl pt ro sr sk sl es sv tr uk me".split()
TEMPLATES = ("Template1", "Template2", "Template3")
RESERVED = set(("personal-information work-experience education-training language profile-skills driving-licence "
                "publication membership social-or-political-activity conference-seminar recommendation projects "
                "skills-assessment honour-award hobbies-interests creative-works volunteering certifications custom-section").split())
SCHEMA = ET.XMLSchema(ET.parse(str(ROOT / "schema/europass-candidate.xsd")))
SECTIONS = {
    "work-experience": "EmploymentHistory/EmployerHistory",
    "education-training": "EducationHistory/EducationOrganizationAttendance",
    "publication": "PublicationHistory/Publication",
    "language": "PersonQualifications/PersonCompetency",
    "profile-skills": "Skills//PersonCompetency",
    "driving-licence": "e:Licenses/e:License"
}


def items(node, path):
    return node.findall(path, NS)


def value(node, path):
    return (node.findtext(path, "", NS) or "").strip()


def fold(s):
    return normalize("NFC", s).strip().lower()


def heading(s):
    return re.sub(r"[\t\n\r ]+", " ", normalize("NFC", s).strip())


def read(path):
    with Path(path).open("rb") as stream:
        return stream.read(MAX + 1)


def parse(data):
    if len(data) > MAX:
        raise ValueError("XML exceeds 2 MiB")
    text = data.decode("utf-8-sig", errors="strict")
    if "\0" in text or re.search(r"<!DOCTYPE|<!ENTITY|<\?(?!xml\s)", text, re.I):
        raise ValueError("Remove DTDs, entity declarations or processing instructions")
    parser = ET.XMLParser(resolve_entities=False, load_dtd=False, no_network=True, huge_tree=False)
    try:
        root = ET.fromstring(data, parser)
    except ET.XMLSyntaxError as exc:
        raise ValueError(f"Malformed XML near line {exc.lineno}. Check escaping and tags") from None
    if root.getroottree().docinfo.encoding.upper() != "UTF-8":
        raise ValueError("Use UTF-8 encoding")
    if root.tag != "{%s}Candidate" % NS[None]:
        raise ValueError("Expected a Europass Candidate root and namespace")
    for path in ("hr:DocumentID", "CandidateSupplier", "CandidatePerson", "CandidateProfile",
                 "RenderingInformation/Design/SectionsOrder"):
        if len(items(root, path)) != 1:
            raise ValueError(f"Expected one {path}")
    for parent in ("CandidateSupplier/PersonContact", "CandidatePerson"):
        for field in ("oa:GivenName", "hr:FamilyName"):
            if not value(root, parent + "/PersonName/" + field):
                raise ValueError(f"Missing {parent} name field {field}")
    if not root.find("CandidateProfile", NS).get("languageCode", "").strip():
        raise ValueError("Missing languageCode")
    return root


def safe_link(url):
    try:
        parts = urlsplit(url)
        _ = parts.port
        return (parts.scheme in ("http", "https") and parts.hostname and parts.username is None
                and not re.search(r'[\s<>\\\x00-\x1f"]', url))
    except ValueError:
        return False


def rules(root):
    errors = []

    def check(ok, why):
        if not ok and why not in errors:
            errors.append(why)

    profile = root.find("CandidateProfile", NS)
    check(profile.get("languageCode") in LANG, "Unknown profile language")
    design = root.find("RenderingInformation/Design", NS)
    check(value(design, "Template") in TEMPLATES, "Unsupported template; use Template1, Template2 or Template3")
    for group in items(profile, "Skills/SkillsGroup"):
        check(items(group, "PersonCompetency"), "Empty digital skill group")
    for path in ("Title", "PositionTitle", "hr:DegreeName", "hr:CompetencyName"):
        for node in items(root, ".//" + path):
            check((node.text or "").strip(), "Blank " + path)
    for path, field in [("EmployerHistory", "PositionHistory/PositionTitle"), ("PositionHistory", "PositionTitle"),
                        ("EducationOrganizationAttendance", "EducationDegree/hr:DegreeName"),
                        ("Others", "Title"), ("Other", "Title"), ("Publication", "Title"),
                        ("Section", "Title"), ("SkillsGroup", "Title")]:
        for node in items(root, ".//" + path):
            check(value(node, field), "Missing title for " + path)
    for tag in ("Others", "Other", "Publication", "Section", "SkillsGroup"):
        for node in items(root, ".//" + tag):
            check(len(items(node, "Title")) == 1, "Expected one title for " + tag)
    for path in ("hr:BirthDate", "hr:FormattedDateTime", "Year"):
        for node in items(root, ".//" + path):
            s = node.text or ""
            pattern = r"[0-9]{4}" if path == "Year" else r"[0-9]{4}(-[0-9]{2}){0,2}"
            try:
                if not re.fullmatch(pattern, s):
                    raise ValueError
                date.fromisoformat((s + "-01-01")[:10])
            except ValueError:
                check(False, "Invalid calendar date or year")
    for period in ("AttendancePeriod", "e:EmploymentPeriod", "Date"):
        prefix = "e:" if period.startswith("e:") else ""
        for node in items(root, ".//" + period):
            a, b = [value(node, prefix + k + "Date/hr:FormattedDateTime") for k in ("Start", "End")]
            length = min(len(a), len(b))
            check(a[:length] <= b[:length], "Reversed dates")
            check(not b or value(node, "Ongoing") not in ("true", "1"), "Ongoing education has end date")
            for tag in (prefix + "StartDate", prefix + "EndDate", "Ongoing", "hr:CurrentIndicator"):
                check(len(items(node, tag)) <= 1, "Duplicate date or status")
            check(not b or value(node, "hr:CurrentIndicator") not in ("true", "1"), "Current job has end date")
    for c in items(root, ".//Communication"):
        channel = value(c, "ChannelCode")
        use = value(c, "UseCode")
        check(len(items(c, "ChannelCode")) <= 1, "Multiple channels in one Communication")
        if channel == "Telephone":
            check(re.fullmatch("[1-9][0-9]{0,2}", value(c, "CountryDialing")) and
                  re.fullmatch("[0-9]+", value(c, "oa:DialNumber")) and
                  re.fullmatch("[a-z]{2}", value(c, "CountryCode")) and
                  use in ("home", "work", "mobile", "other"), "Invalid telephone structure")
        elif channel == "Social Media":
            check(use in "facebook twitter instagram linkedin youtube pinterest tumblr other".split(), "Unknown social media type")
        elif not channel:
            check(items(c, "Address"), "Communication needs channel or address")
        if channel in ("Email", "Web", "Social Media"):
            check(len(items(c, "oa:URI")) == 1, "Expected one URI")
    for node in items(root, ".//oa:URI") + items(root, ".//Link"):
        text = node.text or ""
        if node.tag.endswith("}URI") and value(node.getparent(), "ChannelCode") == "Email":
            check(re.fullmatch(r"[^:@\s/<>]+@[^:@\s/<>]+", text), "Invalid email")
        else:
            check(safe_link(text), "Unsafe or invalid link")
    for path in ("hr:ExecutiveSummary", "oa:Description", "Description", "OccupationalSkillsCovered",
                 "hr:FormattedPublicationDescription"):
        for node in items(root, ".//" + path):
            plain = re.sub(r"</?(p|ul|ol|li|strong|em|br|b|i|span)\s*/?>", "", node.text or "", flags=re.I)
            check("<" not in plain and not len(node), "Unsupported rich text markup")
    seen = set()
    for skill in items(profile, "Skills//PersonCompetency"):
        name = fold(value(skill, "hr:CompetencyName"))
        check(value(skill, "hr:TaxonomyID") == "Digital_Skill" and name, "Invalid digital skill")
        check(name not in seen, "Duplicate skill")
        seen.add(name)
    language_keys = set()
    for language in items(profile, "PersonQualifications/PersonCompetency"):
        code = value(language, "CompetencyID")
        check(code and value(language, "hr:TaxonomyID") == "language", "Invalid language")
        check(fold(code) not in language_keys, "Duplicate language assessment")
        language_keys.add(fold(code))
        dims = [value(d, "hr:CompetencyDimensionTypeCode") for d in items(language, "e:CompetencyDimension")]
        allowed = {"CEF-Understanding-Listening", "CEF-Understanding-Reading", "CEF-Speaking-Interaction",
                   "CEF-Speaking-Production", "CEF-Writing-Production"}
        check(set(dims) <= allowed and len(set(dims)) == len(dims), "Unknown or repeated CEFR dimension")
    for score in items(profile, ".//e:Score"):
        check(re.fullmatch("[ABC][12]", value(score, "hr:ScoreText")), "Invalid CEFR level")
    for code in items(profile, ".//EducationLevelCode"):
        check(re.fullmatch("[1-8]", code.text or ""), "Invalid EQF level")
    required = {key for key, path in SECTIONS.items() if items(profile, path)}
    if items(root, "CandidatePerson/PrimaryLanguageCode"):
        required.add("language")
    custom = set()
    for section in items(profile, "Others"):
        check(len(items(section, "Other")) == 1, "Use one Other per Others")
        raw = section.findtext("Title", "", NS)
        key = heading(raw)
        check(raw == key, "Use a consistent custom heading without extra whitespace")
        check(key not in RESERVED, "Custom title conflicts with a standard section key")
        custom.add(key)
    listed = set()
    for section in items(root, "RenderingInformation/Design/SectionsOrder/Section"):
        raw = section.findtext("Title", "", NS)
        key = heading(raw)
        check(raw == key, "Use a consistent rendering heading without extra whitespace")
        check(key not in listed, "Duplicate rendering entry")
        listed.add(key)
        flag = value(section, "Custom") in ("true", "1")
        check(key in required or key in custom or key == "personal-information", "Unknown or empty rendering entry")
        check(flag == (key in custom), "Custom flag and heading disagree")
    check(required <= listed, "Missing standard rendering entry")
    check(custom <= listed, "Missing explicit custom rendering entry")
    for container in ("Projects", "Certifications", "NetworksAndMemberships", "VoluntaryWorks",
                      "ConferencesAndSeminars", "EmploymentReferences", "CourseCertifications"):
        for node in items(profile, container):
            check(not len(node), "Use Others for " + container)
    return errors


def validate(data):
    root = parse(data)
    issues = rules(root)
    if not SCHEMA.validate(root):
        # Report the offending QName and line without echoing private CV values.
        for error in reversed(list(SCHEMA.error_log)[:10]):
            node = None
            if error.path:
                try:
                    matches = root.xpath(error.path, namespaces={k:v for k,v in NS.items() if k})
                    node = matches[0] if matches else None
                except ET.XPathError:
                    pass
            qname = node.tag if node is not None and hasattr(node, "tag") else "unknown element"
            issues.insert(0, f"Unofficial XSD failed at line {error.line}: {qname} ({error.type_name})")
    return issues


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description="Offline only. No official import test.")
    cli.add_argument("files", nargs="+")
    cli.add_argument("--level", choices=("1", "2"), default="2")
    args = cli.parse_args()
    failed = False
    for index, file in enumerate(args.files, start=1):
        try:
            data = read(file)
            parse(data)
            print(f"File {index} - Level 1 passed")
            if args.level == "2":
                errors = validate(data)
                if errors:
                    failed = True
                    print("Level 2 failed - " + ", ".join(errors))
                else:
                    print("Level 2 passed - unofficial XSD and local rules")
        except (OSError, ValueError) as exc:
            failed = True
            print(f"File {index} - Level 1 failed -", "Unreadable file or non-UTF-8 data" if isinstance(exc, (OSError, UnicodeError)) else exc)
    raise SystemExit(int(failed))
