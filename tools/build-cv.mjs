#!/usr/bin/env node
// Based on europass-cv by Stefano Zeppieri (2026), CC BY 4.0. Modifications are documented in NOTICE.md.
/**
 * Build a Europass Candidate XML from a plain JSON description of a CV.
 *
 *   node tools/build-cv.mjs cv.json > cv.xml
 *
 * The JSON shape is documented in docs/cv-json.md (see examples/cv.json). This script applies common importer rules: SectionsOrder derived from the content, one Others per custom
 * entry, telephone with CountryDialing, codified social media types, HTML escaped inside text nodes,
 * dates with the precision you give (YYYY, YYYY-MM, YYYY-MM-DD) and rejected when impossible.
 * Warnings for values outside the codification lists go to stderr; the XML goes to stdout.
 *
 * No dependencies. Node 20 or later.
 */
import { pathToFileURL } from "node:url";
import { readFileSync, statSync } from "node:fs";
import {saveNew} from "./save-new.mjs";
import {checkShape, cvDate as date, fold, heading, RESERVED} from "./cv-input.mjs";

const SOCIAL = ["facebook", "twitter", "instagram", "linkedin", "youtube", "pinterest", "tumblr", "other"];
const PHONE_TYPES = ["home", "work", "mobile", "other"];
const LICENCES = ["AM", "A1", "A2", "A", "B1", "B", "BE", "C1", "C1E", "C", "CE", "D1", "D1E", "D", "DE"];
const NACE = [..."ABCDEFGHIJKLMNOPQRSTU", "NS"];
const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"];
const CEF_DIMENSIONS = [
  ["listening", "CEF-Understanding-Listening"],
  ["reading", "CEF-Understanding-Reading"],
  ["spokenInteraction", "CEF-Speaking-Interaction"],
  ["spokenProduction", "CEF-Speaking-Production"],
  ["writing", "CEF-Writing-Production"],
];
// Country calling codes, longest first, for phone strings like "+39 333 0000000".
const DIALING = [
  ["351", "pt"], ["352", "lu"], ["353", "ie"], ["354", "is"], ["355", "al"], ["356", "mt"], ["357", "cy"],
  ["358", "fi"], ["359", "bg"], ["370", "lt"], ["371", "lv"], ["372", "ee"], ["373", "md"], ["380", "ua"],
  ["381", "rs"], ["385", "hr"], ["386", "si"], ["387", "ba"], ["389", "mk"], ["420", "cz"], ["421", "sk"],
  ["30", "gr"], ["31", "nl"], ["32", "be"], ["33", "fr"], ["34", "es"], ["36", "hu"], ["39", "it"], ["40", "ro"],
  ["41", "ch"], ["43", "at"], ["44", "gb"], ["45", "dk"], ["46", "se"], ["47", "no"], ["48", "pl"], ["49", "de"],
  ["90", "tr"], ["91", "in"], ["81","jp"], ["86","cn"], ["61","au"], ["55","br"],
];

const warnings = [];
const warn = (m) => warnings.push(m);

/* ---------- tiny XML builder ---------- */
const CONTROL = /[\x00-\x08\x0B\x0C\x0E-\x1F]/g;
const esc = (v) => String(v).replace(CONTROL, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (v) => esc(v).replace(/"/g, "&quot;");
/** el(name, attrs?, ...children); falsy children are skipped; strings are text. */
const elements = new WeakSet();
const attributes = new WeakSet();
function attr(a) { attributes.add(a); return a; }
function el(name, ...rest) {
  let attrs = {};
  if (rest[0] && attributes.has(rest[0])) attrs = rest.shift();
  const children = rest.flat(Infinity).filter((c) => c !== false && c !== null && c !== undefined && c !== "");
  const node = { name, attrs, children };
  elements.add(node);
  return node;
}
function write(n) {
  if (typeof n !== "object") return esc(n);
  if (!elements.has(n) || typeof n.name !== "string") throw Error("Expected a scalar CV value");
  const value = n.children.filter(c=>typeof c !== "object").join("");
  if (["Link","oa:URI"].includes(n.name)) {
    if (n.name === "oa:URI" && /^[^:@\s/<>]+@[^:@\s/<>]+$/.test(value)) { /* Email */ }
    else if (!/^https?:\/\/[^/\s]/i.test(value) || /[\s<>\\"]/.test(value) || !URL.canParse(value) || new URL(value).username || new URL(value).password)
      throw Error("Expected a safe HTTP(S) link or email");
  }
  if (["oa:Description","Description","hr:ExecutiveSummary","OccupationalSkillsCovered","hr:FormattedPublicationDescription"].includes(n.name)
    && value.replace(/<\/?(?:p|ul|ol|li|strong|em|br|b|i|span)\s*\/?>/gi,"").includes("<"))
    throw Error("Unsupported rich text markup");
  const a = Object.entries(n.attrs).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => ` ${k}="${escAttr(v)}"`).join("");
  return n.children.length ? `<${n.name}${a}>${n.children.map(write).join("")}</${n.name}>` : `<${n.name}${a}/>`;
}
/** Plain text or HTML -> the escaped HTML the editor stores. Plain text becomes <p> per paragraph. */
const html = (text) => {
  if (!text) return "";
  const t = String(text).trim();
  if (/<\/?(p|ul|ol|li|strong|em|br|b|i|span)\b/i.test(t)) return t;
  return t.split(/\n{2,}|\r?\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("");
};
const list = (items) => (items?.length ? `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : "");

/* ---------- dates ---------- */
const dated = (wrapper, v) => el(wrapper, el("hr:FormattedDateTime", v));

/* ---------- phone ---------- */
function phone(p, i) {
  if (!p) return null;
  if (typeof p === "object") {
    if (!p.dialing || !p.number || !/^[0-9().\s-]+$/.test(p.number)) throw new Error(`person.phones[${i}]: needs dialing and number`);
    return { dialing: String(p.dialing).replace(/^\+/, ""), number: String(p.number).replace(/\D/g, ""), country: p.country ?? "", type: p.type ?? "mobile" };
  }
  if (!/^[+0-9().\s-]+$/.test(p)) throw Error("Check phone digits");
  const digits = String(p).replace(/[^\d+]/g, "");
  const intl = digits.match(/^(?:\+|00)(\d+)$/);
  if (!intl) throw new Error(`person.phones[${i}]: give an international number (+39 ...) or {dialing, number, country}`);
  const hit = DIALING.find(([c]) => intl[1].startsWith(c));
  if (!hit) throw new Error(`person.phones[${i}]: unknown or shared country code, use {dialing, number, country}`);
  return { dialing: hit[0], number: intl[1].slice(hit[0].length), country: hit[1], type: "mobile" };
}

/* ---------- sections ---------- */
function person(cv) {
  const p = cv.person ?? {};
  if (!p.givenName?.trim() || !p.familyName?.trim()) throw new Error("person.givenName and person.familyName are required");
  const emails = [].concat(p.email ?? p.emails ?? []);
  const phones = [].concat(p.phones ?? p.phone ?? []).map(phone).filter(Boolean);
  for (const email of emails) {
    if (!/^[^:@\s/<>]+@[^:@\s/<>]+$/.test(email)) throw Error("Check email syntax");
  }
  const socials = (p.socialMedia ?? []).map((s) => {
    if (!SOCIAL.includes(s.type)) warn(`socialMedia type "${s.type}" is not codified (${SOCIAL.join(", ")}): it will be flagged; use "websites" instead`);
    return s;
  });
  phones.forEach((ph) => { if (!PHONE_TYPES.includes(ph.type)) warn(`phone type "${ph.type}" not codified (${PHONE_TYPES.join(", ")})`); });
  for (const ph of phones) {
    if (!/^[1-9]\d{0,2}$/.test(ph.dialing) || !/^\d+$/.test(ph.number) || !/^[a-z]{2}$/.test(ph.country))
      throw Error("Invalid telephone, supply dialing, number and country");
  }
  const a = p.address;
  const tongues = [].concat(p.motherTongues ?? p.motherTongue ?? []);
  return el("CandidatePerson",
    el("PersonName", el("oa:GivenName", p.givenName), el("hr:FamilyName", p.familyName)),
    emails.map((e) => el("Communication", el("ChannelCode", "Email"), el("oa:URI", e))),
    socials.map((s) => el("Communication", el("ChannelCode", "Social Media"), el("UseCode", s.type), el("oa:URI", s.url))),
    (p.websites ?? []).map((u) => el("Communication", el("ChannelCode", "Web"), el("oa:URI", u))),
    phones.map((ph) => el("Communication", el("ChannelCode", "Telephone"), el("UseCode", ph.type), el("CountryDialing", ph.dialing), el("oa:DialNumber", ph.number), ph.country && el("CountryCode", ph.country))),
    a && el("Communication", el("UseCode", "home"), el("Address", attr({ type: "home" }), a.line && el("oa:AddressLine", a.line), a.city && el("oa:CityName", a.city), a.country && el("CountryCode", a.country), a.postalCode && el("oa:PostalCode", a.postalCode))),
    p.nationality && el("NationalityCode", p.nationality),
    date(p.birthDate, "person.birthDate") && el("hr:BirthDate", date(p.birthDate, "person.birthDate")),
    p.gender && el("GenderCode", p.gender),
    tongues.map((t) => (typeof t === "string" && /^[a-z]{3}$/.test(t) ? el("PrimaryLanguageCode", attr({ name: "NORMAL" }), t) : el("PrimaryLanguageCode", attr({ name: "FREE_TEXT" }), typeof t === "string" ? t : t.label))),
  );
}

const orgContact = (x) => el("OrganizationContact",
  el("Communication", el("Address", x.city && el("oa:CityName", x.city), x.country && el("CountryCode", x.country))),
  x.website && el("Communication", el("ChannelCode", "Web"), el("oa:URI", x.website)),
);

function work(cv) {
  return el("EmploymentHistory", (cv.workExperience ?? []).map((w, i) => {
    if (w.sector && !NACE.includes(w.sector)) warn(`workExperience[${i}].sector "${w.sector}" is not a NACE section letter`);
    const start = date(w.start, `workExperience[${i}].start`);
    if (w.current != null && typeof w.current !== "boolean") throw Error("Use a boolean for current");
    const end = date(w.end, `workExperience[${i}].end`);
    const current = w.current === true;
    if (current && w.end) throw Error("Current position has an end date");
    return el("EmployerHistory",
      el("hr:OrganizationName", w.employer ?? ""),
      orgContact(w),
      w.sector && el("hr:IndustryCode", w.sector),
      w.link && el("Link", w.link),
      el("PositionHistory",
        el("PositionTitle", attr({ typeCode: "FREETEXT" }), w.title ?? ""),
        el("eures:EmploymentPeriod", start && dated("eures:StartDate", start), end && dated("eures:EndDate", end), (end || w.current != null) && el("hr:CurrentIndicator", current ? "true" : "false")),
        (w.description || w.activities?.length) && el("oa:Description", html(w.description) + list(w.activities)),
        w.city && el("City", w.city),
        w.country && el("Country", w.country),
      ),
    );
  }));
}

function education(cv) {
  return el("EducationHistory", (cv.education ?? []).map((e, i) => {
    if (e.ongoing != null && typeof e.ongoing !== "boolean") throw Error("Use a boolean for ongoing");
    if (e.ongoing && e.end) throw Error("Use an expected date in the description for ongoing education");
    const start = date(e.start, `education[${i}].start`);
    const end = date(e.end, `education[${i}].end`);
    if (e.eqf !== undefined && e.eqf !== null && !(Number(e.eqf) >= 1 && Number(e.eqf) <= 8)) warn(`education[${i}].eqf must be 1..8`);
    return el("EducationOrganizationAttendance",
      el("hr:OrganizationName", e.institution ?? ""),
      orgContact(e),
      el("AttendancePeriod", start && dated("StartDate", start), end && dated("EndDate", end), (end || e.ongoing != null) && el("Ongoing", e.ongoing === true ? "true" : "false")),
      el("EducationDegree",
        el("hr:DegreeName", e.qualification ?? ""),
        e.description && el("OccupationalSkillsCovered", html(e.description)),
        e.fieldOfStudy && el("FieldOfStudy", attr({ typeCode: "URI" }), el("MainFieldOfStudy", el("ProgramConcentration", e.fieldOfStudy))),
        e.grade != null && el("FinalGrade", el("hr:ScoreText", String(e.grade))),
        e.thesis && el("Thesis", e.thesis),
        e.nationalClassification && el("NationalClassification", e.nationalClassification),
        e.credits && el("CreditType", e.creditType ?? "ECTS"),
        e.credits && el("NumberOfCredit", String(e.credits)),
      ),
      e.eqf !== undefined && e.eqf !== null && el("EducationLevelCode", String(e.eqf)),
      e.link && el("Link", e.link),
    );
  }));
}

function languages(cv) {
  return el("PersonQualifications", (cv.languages ?? []).map((l, i) => {
    const code = l.code ? { scheme: "NORMAL", value: l.code } : { scheme: "FREE_TEXT", value: l.label ?? "" };
    if (!code.value) throw new Error(`languages[${i}]: needs code (ISO 639-2) or label`);
    return el("PersonCompetency",
      el("CompetencyID", attr({ schemeName: code.scheme }), code.value),
      el("hr:TaxonomyID", "language"),
      CEF_DIMENSIONS.map(([key, dim]) => {
        const level = l[key];
        if (!level) return null;
        if (!CEFR.includes(level)) warn(`languages[${i}].${key} "${level}" is not a CEFR level`);
        return el("eures:CompetencyDimension", el("hr:CompetencyDimensionTypeCode", dim), el("eures:Score", el("hr:ScoreText", level)));
      }),
    );
  }));
}

function skills(cv) {
  const seen = new Set();
  const one = (s) => {
    const k = fold(s);
    if (!k || seen.has(k)) { if (k) warn("Repeated digital skill omitted; first spelling preserved."); return null; }
    seen.add(k);
    return el("PersonCompetency", el("hr:TaxonomyID", "Digital_Skill"), el("hr:CompetencyName", String(s).trim()));
  };
  const flat = [], groups = [];
  for (const skill of cv.digitalSkills ?? []) {
    if (typeof skill === "string") {
      const item = one(skill);
      if (item) flat.push(item);
    } else {
      const items = skill.skills.map(one).filter(Boolean);
      if (items.length) groups.push(el("SkillsGroup", el("Title", skill.title), items));
    }
  }
  return el("Skills", flat, groups);
}

function licences(cv) {
  return el("eures:Licenses", (cv.drivingLicences ?? []).map((c) => {
    if (!LICENCES.includes(c)) warn(`driving licence "${c}" is not a codified category (${LICENCES.join(", ")})`);
    return el("eures:License", el("hr:LicenseTypeCode", c));
  }));
}

/** One <Others> per entry, same title: the importer keeps only the last Other of an Others and merges same-titled Others. */
function custom(cv) {
  return (cv.customSections ?? []).flatMap((s, i) => (s.entries ?? []).map((e, j) => {
    if (!e.title || !String(e.title).trim()) throw new Error(`customSections[${i}].entries[${j}]: title is required (the editor flags blank titles)`);
    return el("Others", el("Title", heading(s.title)),
      el("Other", el("Title", e.title),
        (e.start || e.end) && el("Date", e.start && dated("StartDate", date(e.start, "custom entry start")), e.end && dated("EndDate", date(e.end, "custom entry end"))),
        e.description && el("Description", html(e.description)),
        [...new Set(e.links ?? [])].map((l) => el("Link", l)),
      ));
  }));
}

function publications(cv) {
  return el("PublicationHistory", (cv.publications ?? []).map((p) => el("Publication",
    p.description && el("hr:FormattedPublicationDescription", html(p.description)),
    el("Title", p.title ?? ""), p.year && el("Year", String(p.year)), p.reference && el("Reference", p.reference),
    p.doi && el("DOI", el("Link", p.doi)), p.authors && el("Authors", p.authors), p.journal && el("Journal", p.journal),
    p.publisher && el("Publisher", p.publisher), p.volume && el("Volume", String(p.volume)),
  )));
}

function sectionsOrder(cv, skillsNode) {
  const s = [];
  if (cv.workExperience?.length) s.push("work-experience");
  if (cv.education?.length) s.push("education-training");
  if (cv.languages?.length || cv.person?.motherTongues?.length || cv.person?.motherTongue) s.push("language");
  if (skillsNode.children.length) s.push("profile-skills");
  if (cv.drivingLicences?.length) s.push("driving-licence");
  if (cv.publications?.length) s.push("publication");
  const custom = new Set((cv.customSections ?? []).filter(x=>x.entries?.length).map(x=>heading(x.title)));
  for (const title of custom) {
    if (!title || RESERVED.has(title)) throw Error("Empty or ambiguous custom heading");
    s.push(title);
  }
  const order = [...new Set([...(cv.sectionsOrder ?? []).map(heading), ...s])];
  if (order.some(x=>!s.includes(x))) throw Error("Unknown section in sectionsOrder");
  return order.map(x=>el("Section", el("Title", x), custom.has(x) && el("Custom","true")));
}

export function buildCandidate(cv) {
  warnings.length = 0;
  checkShape(cv, "cv");
  const scheme = cv.schemeId ?? "europass-cv";
  const lang = cv.language ?? "en";
  if (!"en bg hr cs da nl et fi fr de el hu is ga it lv lt mk mt no pl pt ro sr sk sl es sv tr uk me".split(" ").includes(lang))
    throw Error("Unsupported profile language");
  for (const s of cv.customSections ?? []) if (!s.entries?.length) throw Error("Custom section needs entries");
  const p = cv.person ?? {};
  const t = cv.template ?? {};
  const period = (x, path) => {
    const a = date(x.start, path + ".start"), b = date(x.end, path + ".end");
    const width = Math.min(a?.length ?? 0, b?.length ?? 0);
    if (width && a.slice(0, width) > b.slice(0, width)) throw Error(path + ": reversed dates");
  };
  for (const key of ["workExperience", "education"]) (cv[key] ?? []).forEach((x,i) => period(x, key + "[" + i + "]"));
  (cv.customSections ?? []).forEach((group,i) => group.entries.forEach((entry,j) =>
    period(entry, `customSections[${i}].entries[${j}]`)));
  const seenLanguages = new Set();
  (cv.languages ?? []).forEach((l,i) => {
    const key = fold(l.code ?? l.label);
    if (seenLanguages.has(key)) throw Error(`cv.languages[${i}]: duplicate language assessment; combine the dimensions`);
    seenLanguages.add(key);
  });
  (cv.education ?? []).forEach((e,i) => {
    if (e.creditType && !e.credits) throw Error(`cv.education[${i}].creditType: provide credits too`);
  });
  const skillsNode = skills(cv);
  const doc = el("Candidate", attr({
    "xsi:schemaLocation": "http://www.europass.eu/1.0 Candidate.xsd",
    xmlns: "http://www.europass.eu/1.0",
    "xmlns:oa": "http://www.openapplications.org/oagis/9",
    "xmlns:eures": "http://www.europass_eures.eu/1.0",
    "xmlns:hr": "http://www.hr-xml.org/3",
    "xmlns:xsi": "http://www.w3.org/2001/XMLSchema-instance",
  }),
    el("hr:DocumentID", attr({ schemeID: scheme, schemeName: "DocumentIdentifier", schemeAgencyName: "EUROPASS", schemeVersionID: "4.0" })),
    el("CandidateSupplier",
      el("hr:PartyID", attr({ schemeID: scheme, schemeName: "PartyID", schemeAgencyName: "EUROPASS", schemeVersionID: "1.0" })),
      el("hr:PartyName", "Owner"),
      el("PersonContact", el("PersonName", el("oa:GivenName", p.givenName ?? ""), el("hr:FamilyName", p.familyName ?? "")),
        [].concat(p.email ?? p.emails ?? []).slice(0, 1).map((e) => el("Communication", el("ChannelCode", "Email"), el("oa:URI", e)))),
      el("hr:PrecedenceCode", "1"),
    ),
    person(cv),
    el("CandidateProfile", attr({ languageCode: lang }),
      el("hr:ID", attr({ schemeID: scheme, schemeName: "CandidateProfileID", schemeAgencyName: "EUROPASS", schemeVersionID: "1.0" }), cv.id ?? ""),
      cv.summary && el("hr:ExecutiveSummary", html(cv.summary)),
      work(cv), education(cv), licences(cv), el("Certifications"), publications(cv), languages(cv),
      el("EmploymentReferences"), el("CreativeWorks"), el("Projects"), el("SocialAndPoliticalActivities"), skillsNode,
      el("NetworksAndMemberships"), el("ConferencesAndSeminars"), el("VoluntaryWorks"), el("CourseCertifications"),
      custom(cv),
    ),
    el("RenderingInformation", el("Design",
      el("Template", t.name ?? "Template1"), el("Color", t.color ?? "Default"), el("FontSize", t.fontSize ?? "Medium"),
      el("Logo", t.logo ?? "FirstPage"), el("PageNumbers", t.pageNumbers === false ? "false" : "true"),
      el("SectionsOrder", sectionsOrder(cv, skillsNode)),
    )),
  );
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` + write(doc);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const file = process.argv[2];
  if (!file) { console.error("usage: node tools/build-cv.mjs cv.json [new-output.xml]"); process.exit(2); }
  try {
    if (statSync(file).size > 2097152) throw Error("JSON exceeds 2 MiB");
    const xml = buildCandidate(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(readFileSync(file))));
    if (Buffer.byteLength(xml) >= 2097152) throw Error("XML exceeds 2 MiB");
    for (const w of warnings) console.error(`warning: ${w}`);
    if (process.argv[3]) saveNew(process.argv[3],xml+"\n");
    else process.stdout.write(xml + "\n");
  } catch (e) {
    console.error(`error: ${e.message}`);
    process.exit(1);
  }
}
