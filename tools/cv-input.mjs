// Validation for the supported generator input. Unknown keys are errors, not omissions.
const fail = (path, why) => { throw new Error(path + ": " + why); };
const str = (v, p) => {
  if (typeof v !== "string" || !v.trim()) fail(p, "expected nonblank text");
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/u.test(v)) fail(p, "contains a character not allowed in XML");
};
const boolean = (v, p) => { if (typeof v !== "boolean") fail(p, "expected true or false"); };
const scal = (v, p) => { if (typeof v !== "number" || !Number.isFinite(v)) str(v, p); };
const list = (check, min = 0) => (v, p) => {
  if (!Array.isArray(v) || v.length < min) fail(p, min ? "expected a nonempty list" : "expected a list");
  v.forEach((item, i) => check(item, p + "[" + i + "]"));
};
const one = (...values) => (v, p) => { if (!values.includes(v)) fail(p, "expected one of " + values.join(", ")); };
const match = (re, message) => (v, p) => { str(v, p); if (!re.test(v)) fail(p, message); };
const nullable = fn => (v, p) => { if (v !== null) fn(v, p); };
const object = (fields, required = [], exclusive = []) => (v, p) => {
  if (v === null || typeof v !== "object" || Array.isArray(v)) fail(p, "expected an object");
  for (const [key, val] of Object.entries(v)) {
    if (!Object.hasOwn(fields, key)) fail(p + "." + key, "unsupported field; correct the name or use a custom section");
    fields[key](val, p + "." + key);
  }
  for (const key of required) if (!Object.hasOwn(v, key)) fail(p + "." + key, "required");
  for (const [a,b] of exclusive) if (Object.hasOwn(v,a) && Object.hasOwn(v,b)) fail(p, "provide either " + a + " or " + b + ", not both");
};
export const TEMPLATES = ["Template1", "Template2", "Template3"];
const country = match(/^[a-z]{2}$/, "expected a lowercase two-letter country code");
const language = match(/^[a-z]{3}$/, "expected a lowercase three-letter language code; use label for uncodified languages");
const strings = list(str);
const numberPart = match(/^[0-9().\s-]+$/, "expected phone digits as text");
const phoneObject = object({
  dialing: match(/^\+?[1-9]\d{0,2}$/, "expected 1–3 international dialing digits"),
  number: numberPart, country, type: one("home", "work", "mobile", "other"),
}, ["dialing", "number", "country"]);
const phoneValue = (v,p) => typeof v === "string" ? str(v,p) : phoneObject(v,p);
const tongue = (v,p) => typeof v === "string" ? str(v,p) : object({label:str},["label"])(v,p);
const person = object({
  givenName:str, familyName:str, email:str, emails:strings, phone:phoneValue, phones:list(phoneValue),
  address:object({line:str,city:str,country,postalCode:str}), nationality:country, birthDate:nullable(str),
  gender:one("male","female","other","do_not_indicate"),
  socialMedia:list(object({type:one("facebook","twitter","instagram","linkedin","youtube","pinterest","tumblr","other"),url:str},["type","url"])),
  websites:strings, motherTongue:tongue, motherTongues:list(tongue),
}, ["givenName","familyName"], [["email","emails"],["phone","phones"],["motherTongue","motherTongues"]]);
export function cvDate(v, p) {
  if (v == null) return null;
  const s = v.trim();
  const m = /^(?!0000)(\d{4})(?:-(\d\d)(?:-(\d\d))?)?$/.exec(s);
  if (!m) fail(p,"use YYYY, YYYY-MM or YYYY-MM-DD");
  const y = Number(m[1]), month = Number(m[2]), day = Number(m[3]);
  const max = [31,y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28,31,30,31,30,31,31,30,31,30,31];
  if ((m[2] && (month < 1 || month > 12)) || (m[3] && !(day >= 1 && day <= max[month-1]))) fail(p,"invalid calendar date");
  return s;
}
const timestamp = (v,p) => { str(v,p); cvDate(v,p); };
const dates = {start:nullable(timestamp),end:nullable(timestamp)};
const org = {city:str,country,website:str,link:str};
const work = object({title:str,employer:str,...org,...dates,current:nullable(boolean),
  sector:one(..."ABCDEFGHIJKLMNOPQRSTU","NS"),description:str,activities:strings},["title"]);
const eqf = (v,p) => { if (!/^[1-8]$/.test(String(v)) || !["string","number"].includes(typeof v)) fail(p,"expected an EQF level from 1 to 8"); };
const credits = (v,p) => { scal(v,p); if (!/^\d+(?:\.\d+)?$/.test(String(v)) || Number(v) <= 0) fail(p,"expected positive credits"); };
const edu = object({qualification:str,institution:str,...org,...dates,ongoing:nullable(boolean),eqf,grade:scal,thesis:str,
  description:str,fieldOfStudy:str,credits,creditType:str,nationalClassification:str},["qualification"]);
const cefr = one("A1","A2","B1","B2","C1","C2");
const languages = (v,p) => {
  object({code:language,label:str,listening:cefr,reading:cefr,spokenInteraction:cefr,spokenProduction:cefr,writing:cefr},
    [],[["code","label"]])(v,p);
  if (!v.code && !v.label) fail(p,"provide a language code or a label");
};
const skill = (v,p) => typeof v === "string" ? str(v,p) : object({title:str,skills:list(str,1)},["title","skills"])(v,p);
const publication = object({title:str,description:str,year:(v,p)=>{scal(v,p); if (!/^(?!0000)\d{4}$/.test(String(v))) fail(p,"expected a four-digit publication year");},
  reference:str,doi:str,authors:str,journal:str,publisher:str,volume:scal},["title"]);
const custom = object({title:str,entries:list(object({title:str,...dates,description:str,links:strings},["title"]),1)},["title","entries"]);
export const RESERVED = new Set("personal-information work-experience education-training language profile-skills driving-licence publication membership social-or-political-activity conference-seminar recommendation projects skills-assessment honour-award hobbies-interests creative-works volunteering certifications custom-section".split(" "));
export const heading = s => s.normalize("NFC").trim().replace(/[\t\n\r ]+/g," ");
export const fold = s => s.normalize("NFC").trim().toLowerCase();
export const checkShape = object({
  person, schemeId:str,language:str,id:str,summary:str,workExperience:list(work),education:list(edu),
  languages:list(languages),digitalSkills:list(skill),drivingLicences:list(one("AM","A1","A2","A","B1","B","BE","C1","C1E","C","CE","D1","D1E","D","DE")),
  publications:list(publication),customSections:list(custom),sectionsOrder:strings,
  template:object({name:one(...TEMPLATES),color:str,fontSize:str,logo:str,pageNumbers:boolean}),
},["person"]);
