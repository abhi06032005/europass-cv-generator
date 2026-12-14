import {readFileSync, writeFileSync} from "node:fs";
const read = path => readFileSync(path,"utf8").replace(/\r\n/g,"\n");
export function browserBundle() {
  const input = read("tools/cv-input.mjs").replace(/^export /gm,"");
  const core = read("tools/cv-core.mjs")
    .replace(/^#![^\n]*\n/,"")
    .replace(/^import \{checkShape, cvDate as date, fold, heading, RESERVED\} from "\.\/cv-input\.mjs";\n/m,"")
    .replace(/^export /gm,"");
  if (/^(?:import|export) /m.test(input+"\n"+core)) throw Error("Unexpected module syntax in browser bundle");
  return "// Generated from tools/cv-input.mjs and tools/cv-core.mjs; do not edit.\n" +
    "const europassGenerator = (() => {\nconst {checkShape, cvDate: date, fold, heading, RESERVED} = (() => {\n"+input+"\nreturn {checkShape, cvDate, fold, heading, RESERVED};\n})();\n"+core+
    "\nreturn {buildCandidate, getWarnings};\n})();\n";
}
if (process.argv.includes("--write")) writeFileSync("website/generator.js",browserBundle());
