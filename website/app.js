"use strict";
// Importer observations adapted from Stefano Zeppieri, CC BY 4.0. See NOTICE.md.
// A file:// link may open as plain text in Chrome. Use a same-page Blob
// for offline downloads, preserving the ordinary link as a no-script fallback.
if (location.protocol === "file:") {
  document.querySelector("a.primary").href = URL.createObjectURL(
    new Blob([portableGuide], {type:"text/plain;charset=utf-8"})
  );
}
const $ = id => document.getElementById(id);
const limit = 2 * 1024 * 1024;
const xml = $("xml");
const result = $("result");
const save = $("save");
const tips = [
  $("tip").textContent,
  "Attach both files in the same conversation. If Claude returns a text artifact, copy its entire XML into the checker below.",
  "Attach the instructions and résumé if available. If Gemini cannot access the link, paste the guide directly. Ask for one XML code block if downloads are unavailable."
];
const tabs = [...document.querySelectorAll(".tips button")];
tabs.forEach((button,i) => button.onclick = () => {
  tabs.forEach(tab => tab.setAttribute("aria-pressed", String(tab === button)));
  $("tip").textContent = tips[i];
});
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("prompt").textContent);
    $("copymsg").textContent = "Copied. Paste it into your AI chat.";
  } catch {
    document.querySelector("details").open = true;
    $("copymsg").textContent = "Select and copy the prompt below.";
  }
};
function expect(ok, message) {
  if (!ok) throw Error(message);
}
const ep = "http://www.europass.eu/1.0";
const hr = "http://www.hr-xml.org/3";
const oa = "http://www.openapplications.org/oagis/9";
const eu = "http://www.europass_eures.eu/1.0";
const all = (parent, name, ns=ep) => [...parent.getElementsByTagNameNS(ns,name)];
const children = (parent,name,ns=ep) => [...parent.children].filter(n=>n.localName===name && n.namespaceURI===ns);
const heading = s => s.normalize("NFC").trim().replace(/[\t\n\r ]+/g," ");
const fold = s => s.normalize("NFC").trim().toLowerCase();
const reserved = new Set("personal-information work-experience education-training language profile-skills driving-licence publication membership social-or-political-activity conference-seminar recommendation projects skills-assessment honour-award hobbies-interests creative-works volunteering certifications custom-section".split(" "));
const field = (p,k,ns) => children(p,k,ns)[0]?.textContent.trim() || "";
function one(parent,name,ns) {
  const nodes=children(parent,name,ns);
  expect(nodes.length===1,"Expected one "+name+".");
  return nodes[0];
}
// Check known rich-text fields in their expected parent context.
const richFields = [
  [["CandidateProfile"], "ExecutiveSummary", hr],
  [["CandidateProfile","EmploymentHistory","EmployerHistory","PositionHistory"], "Description", oa],
  [["CandidateProfile","EducationHistory","EducationOrganizationAttendance","EducationDegree"], "OccupationalSkillsCovered", ep],
  [["CandidateProfile","PublicationHistory","Publication"], "FormattedPublicationDescription", hr],
  [["CandidateProfile","Others","Other"], "Description", ep]
];
function richStructure(root, repair=false) {
  const changes=[];
  for (const [path,name,ns] of richFields) {
    const parents=path.reduce((nodes,tag)=>nodes.flatMap(n=>children(n,tag)),[root]);
    for (const parent of parents) {
      const matches=[...parent.children].filter(n=>n.localName===name);
      expect(matches.length<=1,"Duplicate "+name+"; review both values.");
      for (const node of matches) {
        if (node.namespaceURI===ns) continue;
        const expected=ns===hr?"hr:"+name:ns===oa?"oa:"+name:name;
        // Repair only an unprefixed field in the Europass default namespace.
        // Unknown extensions and attributed/nested elements require manual review.
        expect(repair && node.namespaceURI===ep && !node.prefix && !node.attributes.length && !node.children.length,
          "Wrong namespace for "+name+"; expected "+expected+". Use Repair known XML errors if applicable.");
        const replacement=root.ownerDocument.createElementNS(ns,expected);
        replacement.textContent=node.textContent;
        node.replaceWith(replacement);
        changes.push("Corrected namespace of "+name+" → "+expected);
      }
    }
  }
  return changes;
}
function inspect(text, repair=false) {
  expect(text && new Blob([text]).size<=limit,"Choose or paste XML up to 2 MiB.");
  expect(!/<!DOCTYPE|<!ENTITY|<\?(?!xml\s)/i.test(text),"Remove document types, processing instructions or entity declarations.");
  const encoding=text.match(/^<\?xml\s+[^?]*encoding\s*=\s*["']([^"']+)/i)?.[1];
  expect(!encoding || /^utf-8$/i.test(encoding),"Use UTF-8 encoding.");
  const doc=new DOMParser().parseFromString(text,"application/xml");
  expect(!doc.getElementsByTagName("parsererror").length,"Malformed XML. Check for missing tags, unescaped & or incomplete output.");
  const root=doc.documentElement;
  expect(root.localName==="Candidate" && root.namespaceURI===ep,"Expected a Europass Candidate document, including its namespace.");
  one(root,"DocumentID",hr);
  const changes=richStructure(root,repair);
  const person=one(root,"CandidatePerson");
  const profile=one(root,"CandidateProfile");
  const expectedRoot=[[hr,"DocumentID"],[ep,"CandidateSupplier"],[ep,"CandidatePerson"],[ep,"CandidateProfile"],[ep,"RenderingInformation"]];
  expect(root.children.length===expectedRoot.length && expectedRoot.every(([ns,name],i)=>root.children[i].namespaceURI===ns && root.children[i].localName===name),"Unexpected Candidate root structure or order.");
  for (const [ns,name] of [[hr,"ID"],[hr,"ExecutiveSummary"],[ep,"EmploymentHistory"],[ep,"EducationHistory"],[eu,"Licenses"],[ep,"Certifications"],[ep,"PublicationHistory"],[ep,"PersonQualifications"],[ep,"Skills"],[ep,"EmploymentReferences"],[ep,"CreativeWorks"],[ep,"Projects"],[ep,"SocialAndPoliticalActivities"],[ep,"NetworksAndMemberships"],[ep,"ConferencesAndSeminars"],[ep,"VoluntaryWorks"],[ep,"CourseCertifications"]]) {
    const nodes=[...profile.children].filter(n=>n.localName===name);
    expect(nodes.length<=1 && nodes.every(n=>n.namespaceURI===ns),"Wrong namespace or duplicate profile container: "+name);
  }
  for (const parent of [person,one(one(root,"CandidateSupplier"),"PersonContact")]) {
    const name=one(parent,"PersonName");
    expect(field(name,"GivenName",oa) && field(name,"FamilyName",hr),"Check both first and last name.");
  }
  expect("en bg hr cs da nl et fi fr de el hu is ga it lv lt mk mt no pl pt ro sr sk sl es sv tr uk me".split(" ").includes(profile.getAttribute("languageCode")),"Check the CV languageCode.");
  for (const d of [...all(root,"FormattedDateTime",hr),...all(root,"BirthDate",hr),...all(root,"Year")]) {
    const s=d.textContent;
    if (d.localName==="Year") expect(/^\d{4}$/.test(s),"Use a four-digit publication year.");
    const full=(s+"-01-01").slice(0,10);
    const time=Date.parse(full);
    expect(/^(?!0000)\d{4}(-\d\d){0,2}$/.test(s) && (d.localName!=="Year" || s.length===4) && Number.isFinite(time) && new Date(time).toISOString().startsWith(full),"Check dates for impossible days or invalid precision.");
  }
  for (const tag of ["Others","Other","Publication","Section","SkillsGroup"]) {
    for (const item of all(root,tag))
      expect(one(item,"Title").textContent.trim(),"Use one nonblank title for each "+tag+".");
  }
  for (const [tag,ns,status,flagNS] of [["AttendancePeriod",ep,"Ongoing",ep],["EmploymentPeriod",eu,"CurrentIndicator",hr],["Date",ep]]) {
    for (const period of all(profile,tag,ns)) {
      const [start,end]=["StartDate","EndDate"].map(k=>{
        const wrappers=children(period,k,ns);
        expect(wrappers.length<=1,"Remove repeated "+k+".");
        return wrappers.length ? one(wrappers[0],"FormattedDateTime",hr).textContent : "";
      });
      const width=Math.min(start.length,end.length);
      expect(start.slice(0,width)<=end.slice(0,width),"An end date is earlier than its start date.");
      if (status) {
        const flag=field(period,status,flagNS);
        expect(children(period,status,flagNS).length<=1 && ["","true","false","0","1"].includes(flag),"Check the ongoing status.");
        expect(!end || !["true","1"].includes(flag),"An ongoing entry has an end date. Put expected dates in the description.");
      }
    }
  }
  const allowed=["CEF-Understanding-Listening","CEF-Understanding-Reading","CEF-Speaking-Interaction","CEF-Speaking-Production","CEF-Writing-Production"];
  const languageKeys = new Set();
  for (const language of all(profile,"PersonQualifications").flatMap(q=>children(q,"PersonCompetency"))) {
    const code = fold(field(language,"CompetencyID"));
    expect(code && field(language,"TaxonomyID",hr)==="language" && !languageKeys.has(code),"Check for missing or duplicate language assessments.");
    languageKeys.add(code);
    const seen=new Set();
    for (const d of children(language,"CompetencyDimension",eu)) {
      const key=field(d,"CompetencyDimensionTypeCode",hr);
      expect(allowed.includes(key) && !seen.has(key),"Check for missing, repeated or unknown language assessments.");
      seen.add(key);
      expect(/^[ABC][12]$/.test(field(one(d,"Score",eu),"ScoreText",hr)),"Use a language level from A1 to C2.");
    }
  }
  for (const item of all(root,"Communication")) {
    const code=field(item,"ChannelCode");
    if (code==="Telephone") expect(/^[1-9]\d{0,2}$/.test(field(item,"CountryDialing")) &&
      /^\d+$/.test(field(item,"DialNumber",oa)) && /^[a-z]{2}$/.test(field(item,"CountryCode")) &&
      ["home","work","mobile","other"].includes(field(item,"UseCode")),"Check phone prefix, number, type and country.");
    if (["Web","Email","Social Media"].includes(code)) one(item,"URI",oa);
  }
  for (const n of [...all(root,"Link","*"),...all(root,"URI","*")]) {
    const url=n.textContent;
    if (n.localName==="URI" && field(n.parentElement,"ChannelCode")==="Email") {
      expect(/^[^:@\s/<>]+@[^:@\s/<>]+$/.test(url),"Check email syntax.");
    } else {
      let parsed;
      try {parsed = new URL(url);} catch {}
      expect(parsed && /^https?:\/\/[^/]/i.test(url) && !/[\s<>\\"]/.test(url) && !parsed.username && !parsed.password,"Only absolute HTTP or HTTPS links without credentials are supported.");
    }
  }
  for (const name of ["ExecutiveSummary","Description","OccupationalSkillsCovered","FormattedPublicationDescription"]) {
    for (const n of all(root,name,"*")) {
      expect(!n.children.length && !n.textContent.replace(/<\/?(p|ul|ol|li|strong|em|br|b|i|span)\s*\/?>/gi,"").includes("<"),"Use escaped rich text without attributes. Keep links in Link fields.");
    }
  }
  const skills=all(profile,"CompetencyName",hr).map(n=>fold(n.textContent));
  for (const group of all(profile,"SkillsGroup")) expect(children(group,"PersonCompetency").length,"Remove empty digital skill groups.");
  expect(!skills.includes("") && skills.length===new Set(skills).size,"Remove blank or duplicate digital skills.");
  const sections = new Map();
  const add=(key,title,count,custom=false)=>{if (count) sections.set(key,{title,count,custom});};
  add("work-experience","Work experience",all(profile,"PositionHistory").length);
  add("education-training","Education",all(profile,"EducationOrganizationAttendance").length);
  add("profile-skills","Digital skills",skills.length);
  add("driving-licence","Driving licence",all(profile,"License",eu).length);
  add("publication","Publications",all(profile,"Publication").length);
  add("language","Languages",all(person,"PrimaryLanguageCode").length+all(profile,"CompetencyID").length);
  for (const publication of children(profile,"PublicationHistory").flatMap(n=>children(n,"Publication"))) {
    const fields=new Map([["FormattedPublicationDescription",hr],...["Title","Year","Reference","DOI","Authors","Journal","Publisher","Volume"].map(name=>[name,ep])]);
    const seen=new Set();
    for (const node of publication.children) {
      expect(fields.get(node.localName)===node.namespaceURI && !seen.has(node.localName),"Unexpected or duplicate publication field: "+node.localName+". Review before importing.");
      seen.add(node.localName);
    }
  }
  for (const [tag,title,ns] of [["PositionHistory","PositionTitle"],["Publication","Title"],["EducationDegree","DegreeName",hr]]) {
    for (const item of all(profile,tag)) expect(field(item,title,ns),"Missing "+title+".");
  }
  for (const item of children(profile,"Others")) {
    const raw=one(item,"Title").textContent, title=heading(raw);
    expect(raw===title && !reserved.has(title),"Use a consistent custom heading, not a reserved section key.");
    expect(title && field(one(item,"Other"),"Title"),"Each Others needs a heading and one titled entry.");
    expect(!sections.has(title)||sections.get(title).custom,"A custom title conflicts with a standard key.");
    add(title,title,1+(sections.get(title)?.count || 0),true);
  }
  const design=one(one(root,"RenderingInformation"),"Design");
  expect(["Template1","Template2","Template3"].includes(field(design,"Template")),"Use Template1, Template2 or Template3.");
  const order=one(design,"SectionsOrder");
  const ordered=new Set();
  const rows=["Personal information"];
  if (field(profile,"ExecutiveSummary",hr)) rows.push("About me");
  for (const section of children(order,"Section")) {
    const raw=one(section,"Title").textContent, key=heading(raw);
    expect(raw===key && !ordered.has(key),"Use one rendering entry per heading, without extra whitespace.");
    ordered.add(key);
    if(key==="personal-information") {
      expect(!["true","1"].includes(field(section,"Custom")),"Personal information is not a custom section.");
      continue;
    }
    const row=sections.get(key);
    expect(row && row.custom===["true","1"].includes(field(section,"Custom")),"Check the section order for duplicates, empty sections or incorrect custom flags.");
    rows.push(row.title+" · "+row.count);
    sections.delete(key);
  }
  expect(!sections.size,"Some sections are missing from SectionsOrder.");
  const output=changes.length ? '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+new XMLSerializer().serializeToString(root) : text;
  return {rows,output,changes};
}

let version=0, readyXML=null;
function reset(message="Check your XML to see the sections and entry counts.",error=false) {
  version++;
  save.disabled=true;
  readyXML=null;
  result.textContent=message;
  result.className=error?"error":"";
  $("sections").replaceChildren();
}
function check(repair=false) {
  try {
    const text=xml.value.trim().replace(/^\x60{3}(?:xml|json)?\s*([\s\S]*?)\s*\x60{3}$/i,"$1");
    expect(text && new Blob([text]).size<=limit,"Choose or paste CV data up to 2 MiB.");
    const json=text.startsWith("{") || text.startsWith("[");
    expect(!repair || !json,"Repair accepts XML; use Check / convert for JSON.");
    const candidate=json ? europassGenerator.buildCandidate(JSON.parse(text)) : text;
    const {rows,output,changes}=inspect(candidate,repair);
    if (changes.length) inspect(output);
    const warnings=json?europassGenerator.getWarnings():[];
    reset((json?"Generated XML locally. ":changes.length?changes.join("; ")+". Original input unchanged. ":"")+"Basic checks passed. Review before importing."+ (warnings.length?" Notes: "+warnings.join("; "):""));
    for (const title of rows) {
      const li=document.createElement("li");
      li.textContent=title;
      $("sections").append(li);
    }
    readyXML=output;
    save.disabled=false;
    return output;
  } catch (error) { reset(error.message,true); }
}
xml.oninput=()=>reset();
$("clear").onclick=()=>{xml.value="";reset();xml.focus();};
$("check").onclick=()=>check();
$("repair").onclick=()=>check(true);
$("demo").onclick=()=>{
  if(xml.value.trim() && !confirm("Replace this XML with a fictional example?")) return;
  xml.value=example;
  check();
};
$("file").onchange=async event=>{
  const file=event.target.files[0];
  if (!file) return;
  event.target.value="";
  reset("Reading…");
  const current=version;
  if (file.size>limit) return reset("File exceeds 2 MiB.",true);
  try {
    const content=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
    if(current!==version) return;
    xml.value=content;
    check();
  } catch { if(current===version) reset("Choose a UTF-8 JSON or XML file.",true); }
};
save.onclick=()=>{
  const text=readyXML;
  if(!text) return;
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([text],{type:"application/xml;charset=utf-8"}));
  a.download="Europass-CV.xml";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
