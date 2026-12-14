import { readFileSync, writeFileSync } from "node:fs";

// Keep both files available when the user opens the kit directly from disk.
const literal = path => JSON.stringify(readFileSync(path, "utf8").replace(/\r\n/g, "\n"));
writeFileSync("website/example.js",
  "const example = " + literal("examples/erasmus.xml") + ";\n" +
  "const portableGuide = " + literal("EUROPASS-AI.txt") + ";\n");
