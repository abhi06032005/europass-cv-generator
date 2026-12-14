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
import {buildCandidate, getWarnings} from "./cv-core.mjs";
export {buildCandidate} from "./cv-core.mjs";

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const file = process.argv[2];
  if (!file) { console.error("usage: node tools/build-cv.mjs cv.json [new-output.xml]"); process.exit(2); }
  try {
    if (statSync(file).size > 2097152) throw Error("JSON exceeds 2 MiB");
    const xml = buildCandidate(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(readFileSync(file))));
    if (Buffer.byteLength(xml) >= 2097152) throw Error("XML exceeds 2 MiB");
    for (const w of getWarnings()) console.error(`warning: ${w}`);
    if (process.argv[3]) saveNew(process.argv[3],xml+"\n");
    else process.stdout.write(xml + "\n");
  } catch (e) {
    console.error(`error: ${e.message}`);
    process.exit(1);
  }
}
