"""Proven ordinary-data generator and editing regressions with fictional records."""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from test_cv import ROOT, XML, EX, build, parse, texts, validate


class Reliability(unittest.TestCase):
    def invalid(self, changes, key):
        record = json.loads((EX / "student.json").read_text(encoding="utf8"))
        record.update(changes)
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "source.json"
            output = Path(directory) / "output.xml"
            source.write_text(json.dumps(record), encoding="utf8")
            result = subprocess.run(["node", ROOT / "tools/build-cv.mjs", source, output], capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(key, result.stderr)
            self.assertFalse(output.exists())
            self.assertEqual(result.stdout, "")

    def test_input_rejections_never_write(self):
        cases = [
            ({"education":[{"qualification":"BSc", "grades":"91/100"}]}, "education[0].grades"),
            ({"education":[None]}, "education[0]"),
            ({"workExperience":"Internship"}, "workExperience"),
            ({"person":{"givenName":55,"familyName":"Kovač"}}, "person.givenName"),
            ({"person":{"givenName":"Zoë","familyName":" "}}, "person.familyName"),
            ({"template":{"name":"Template999"}}, "template.name"),
            ({"template":{"pageNumbers":"false"}}, "template.pageNumbers"),
            ({"languages":[{"code":"eng","reading":"C3"}]}, "languages[0].reading"),
            ({"languages":[{"code":"eng"},{"code":"eng"}]}, "duplicate language assessment"),
            ({"digitalSkills":[{"title":"Tools","skills":[]}]}, "digitalSkills[0].skills"),
            ({"education":[{"qualification":"BSc","start":" 2025 ","end":"2024"}]}, "reversed dates"),
            ({"customSections":[{"title":"volunteering","entries":[{"title":"Server"}]}]}, "custom heading"),
        ]
        for values, path in cases:
            with self.subTest(path=path):
                self.invalid(values, path)

    def test_precision_and_unicode_preserved(self):
        data = build("student",
            person={"givenName":"आशा 莉 🌱","familyName":"D’Arcy","email":"fiction@example.org",
                    "address":{"postalCode":"00120","country":"it"}},
            education=[{"qualification":"BSc","start":" 0096-02-29 ","end":"0096","grade":"91/100",
                        "nationalClassification":"Class II","credits":"12.5"}],
            digitalSkills=["Cafe\u0301",{"title":"Tools","skills":["CAFE\u0301","C++",".NET"]}])
        root = parse(data)
        self.assertEqual(validate(data), [])
        self.assertEqual(texts(root,"hr:FormattedDateTime"), ["0096-02-29","0096"])
        self.assertEqual(texts(root,"oa:GivenName"), ["आशा 莉 🌱"]*2)
        self.assertEqual(texts(root,"oa:PostalCode"), ["00120"])
        self.assertEqual(texts(root,"hr:ScoreText"), ["91/100"])
        self.assertEqual(texts(root,"NationalClassification"), ["Class II"])
        self.assertEqual(texts(root,"hr:CompetencyName"), ["Cafe\u0301","C++",".NET"])

    def test_duplicate_only_group_not_rendered(self):
        xml = build("student",digitalSkills=["Git",{"title":"Tools","skills":["git"]}])
        self.assertEqual(validate(xml),[])
        self.assertFalse(texts(parse(xml),"SkillsGroup"))
        self.assertEqual(texts(parse(xml),"hr:CompetencyName"),["Git"])

    def test_custom_heading_groups_and_link_values(self):
        url = "https://example.org/a%20b?x=1&y=2#part"
        data = build("student",customSections=[
            {"title":" Field   research ","entries":[{"title":"Study A","links":[url,url]}]},
            {"title":"Field research","entries":[{"title":"Study B"}]},
            {"title":"Field Research","entries":[{"title":"Study C"}]},
        ], sectionsOrder=[" Field research "])
        root=parse(data)
        self.assertEqual(validate(data),[])
        self.assertEqual(texts(root,"Other/Title"),["Study A","Study B","Study C"])
        self.assertEqual(texts(root,"Section/Title")[:2],["Field research","education-training"])
        self.assertIn("Field Research",texts(root,"Section/Title"))
        self.assertEqual(texts(root,"Link"),[url])

    def test_editor_no_output_on_xsd_failure_and_no_overwrite(self):
        with tempfile.TemporaryDirectory() as directory:
            source=Path(directory,"original.xml")
            target=Path(directory,"copy.xml")
            before=XML.replace(b"</CandidateProfile>",b"<Extension/></CandidateProfile>")
            source.write_bytes(before)
            cmd=[sys.executable,ROOT/"tools/edit.py",source,target,"--first","Research"]
            reject=subprocess.run(cmd,capture_output=True)
            self.assertEqual(reject.returncode,1)
            self.assertFalse(target.exists())
            save=subprocess.run(cmd+["--keep-unverified"],capture_output=True)
            self.assertEqual(save.returncode,0,save.stderr)
            self.assertIn(b"manual review only",save.stdout)
            after=target.read_bytes()
            self.assertIn(b"<Extension/>",after)
            self.assertIn(b"Delta survey",after)
            self.assertNotEqual(subprocess.run(cmd+["--keep-unverified"],capture_output=True).returncode,0)
            self.assertEqual(target.read_bytes(),after)
            self.assertEqual(source.read_bytes(),before)

    def test_extractor_refuses_ambiguous_attachments(self):
        with tempfile.TemporaryDirectory() as directory:
            source=Path(directory,"cv.pdf")
            target=Path(directory,"cv.xml")
            stream=b"<< /Type /EmbeddedFile >>\nstream\n"+XML+b"\nendstream\n"
            source.write_bytes(b"%PDF-1.7\n"+stream*2+b"%%EOF")
            result=subprocess.run(["node",ROOT/"tools/extract-xml.mjs",source,target],capture_output=True)
            self.assertEqual(result.returncode,1)
            self.assertIn(b"More than one",result.stderr)
            self.assertFalse(target.exists())

    def test_local_validation_rejects_unknown_templates(self):
        self.assertIn("Unsupported template; use Template1, Template2 or Template3",
                      validate(XML.replace(b"Template1",b"Template999")))

    def test_standalone_asset_matches_site_build(self):
        subprocess.run(["node", ROOT/"tools/site.mjs"], check=True, cwd=ROOT)
        self.assertEqual((ROOT/"website/europass-checker.html").read_bytes(),
                         (ROOT/"dist/europass-checker.html").read_bytes())
