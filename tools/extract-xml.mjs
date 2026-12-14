#!/usr/bin/env node
// Based on europass-cv by Stefano Zeppieri (2026), CC BY 4.0. Modifications are documented in NOTICE.md.
/**
 * Extract the Candidate XML embedded in a PDF produced by the Europass editor (or by any tool that
 * follows the same convention: an embedded file "attachment.xml").
 *
 *   node tools/extract-xml.mjs europass-cv.pdf > cv.xml
 *
 * No dependencies: it scans the PDF for /EmbeddedFile streams and inflates them (the editor uses a
 * single FlateDecode filter). If the PDF uses object streams or another filter this prints an error;
 * fall back to `pdfdetach -saveall` (poppler) or pypdf's `reader.attachments`.
 */
import { readFileSync, statSync } from "node:fs";
import {saveNew} from "./save-new.mjs";
import { inflateSync } from "node:zlib";

const file = process.argv[2];
if (!file) {
  console.error("usage: node tools/extract-xml.mjs file.pdf > cv.xml");
  process.exit(2);
}
try {
  if (statSync(file).size > 16*1024*1024) throw Error("PDF exceeds 16 MiB");
  const buf = readFileSync(file);
  const latin = buf.toString("latin1");
  if (!latin.startsWith("%PDF-")) throw Error("Not a PDF file");

  const found = [];
  // Deliberately limited to uncomplicated embedded-file dictionaries. For
  // indirect or nested structures this is not a substitute for a PDF parser.
  const re = /<<((?:(?!<<|>>)[\s\S]){0,4096})>>[ \t]*\r?\n?stream\r?\n/g;
  let m;
  let streams = 0;
  let unreadable = false;
  while ((m = re.exec(latin))) {
    const dict = m[1];
    if (!/\/Type\s*\/EmbeddedFile\b/.test(dict)) continue;
    if (++streams > 16) throw Error("Too many PDF attachments");
    const start = re.lastIndex;
    const length = dict.match(/\/Length\s+(\d+)(?=\s|$)(?!\s+\d+\s+R\b)/)?.[1];
    let end;
    if (length !== undefined) {
      end = start + Number(length);
      if (!/^\r?\n?endstream\b/.test(latin.slice(end,end+12))) { unreadable = true; continue; }
    } else {
      end = latin.indexOf("endstream", start);
      if (end < 0) { unreadable = true; continue; }
    }
    re.lastIndex = end + "endstream".length;
    let raw = buf.subarray(start, end);
    if (length === undefined && raw.length && raw[raw.length - 1] === 0x0a) raw = raw.subarray(0, raw.length - 1);
    if (length === undefined && raw.length && raw[raw.length - 1] === 0x0d) raw = raw.subarray(0, raw.length - 1);
    const flate = /\/Filter\s*\/FlateDecode\b/.test(dict) || /\/Filter\s*\[\s*\/FlateDecode\s*\]/.test(dict);
    if (!flate && /\/Filter\b/.test(dict)) {
      unreadable = true;
      console.error("warning: unsupported attachment filter; use a full PDF attachment extractor");
      continue;
    }
    try {
      const bytes = flate ? inflateSync(raw, {maxOutputLength: 2097152}) : raw;
      if (bytes.length > 2097152) { unreadable = true; continue; }
      const first = bytes.subarray(0, 256).toString("latin1").replace(/^ï»¿/, "");
      if (!/^\s*</.test(first)) continue;
      const text = new TextDecoder("utf8",{fatal:true}).decode(bytes);
      if (/^\s*(?:<\?xml[^?]*\?>\s*)?<(?:[\w.-]+:)?Candidate(?=[\s>])/.test(text)) found.push(text);
    } catch (e) {
      unreadable = true;
      console.error("warning: an embedded stream could not be decoded");
    }
  }

  if (found.length && unreadable) {
    console.error("Some attachments could not be checked. Nothing was written; use a full PDF attachment extractor.");
    process.exit(1);
  }
  if (!found.length) {
    console.error("No Candidate XML found among the embedded files. Is this a PDF exported by the Europass editor? Try `pdfdetach -saveall file.pdf`.");
    process.exit(1);
  }
  if (found.length > 1) {
    console.error("More than one Candidate XML attachment found. Nothing was written. Extract attachments individually and choose the intended CV.");
    process.exit(1);
  }
  const xml = found[0].trimEnd() + "\n";
  if (process.argv[3]) saveNew(process.argv[3],xml);
  else process.stdout.write(xml);
} catch (error) {
  console.error("Extraction failed: " + error.message);
  process.exitCode = 1;
}
