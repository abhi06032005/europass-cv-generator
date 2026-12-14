import {mkdirSync,copyFileSync,writeFileSync,readFileSync} from "node:fs";
mkdirSync("dist",{recursive:true});
for (const name of ["style.css","app.js","example.js"]) copyFileSync("website/"+name,"dist/"+name);
copyFileSync("EUROPASS-AI.txt","dist/EUROPASS-AI.txt");
writeFileSync("dist/index.html",readFileSync("website/index.html","utf8").replace("../EUROPASS-AI.txt","EUROPASS-AI.txt"));
