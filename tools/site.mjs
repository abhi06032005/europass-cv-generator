import {mkdirSync,copyFileSync,writeFileSync,readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {browserBundle} from "./browser-bundle.mjs";
if (readFileSync("website/generator.js","utf8").replace(/\r\n/g,"\n") !== browserBundle()) throw Error("Run node tools/browser-bundle.mjs --write");
mkdirSync("dist",{recursive:true});
for (const name of ["style.css","app.js","example.js","generator.js"]) copyFileSync("website/"+name,"dist/"+name);
copyFileSync("EUROPASS-AI.txt","dist/EUROPASS-AI.txt");
const html = readFileSync("website/index.html","utf8").replace("../EUROPASS-AI.txt","EUROPASS-AI.txt");
writeFileSync("dist/index.html", html);

// One-file offline kit: no archive, local server or extra assets needed.
const js = name => readFileSync("website/"+name, "utf8").replace(/<\/script/gi, "<\\/script");
const css = readFileSync("website/style.css","utf8");
const demo = js("example.js"), generator = js("generator.js"), app = js("app.js");
const hash = content => "'sha256-" + createHash("sha256").update(content).digest("base64") + "'";
const standalone = html.replace("style-src 'self'; script-src 'self';", "style-src " + hash(css) + "; script-src " + hash(demo) + " " + hash(generator) + " " + hash(app) + ";")
  .replace('<link rel="stylesheet" href="style.css">', () => "<style>"+css+"</style>")
  .replace('<script defer src="example.js"></script>\n<script defer src="generator.js"></script>\n<script defer src="app.js"></script>', "")
  .replace("</body>", () => "<script>"+demo+"</script>\n<script>"+generator+"</script>\n<script>"+app+"</script>\n</body>");
writeFileSync("dist/europass-checker.html",standalone);
