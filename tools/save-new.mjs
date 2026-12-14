import {closeSync, fsyncSync, linkSync, mkdtempSync, openSync, rmSync, writeFileSync} from "node:fs";
import {dirname, join, resolve} from "node:path";

export function saveNew(output, text) {
  const target = resolve(output);
  const folder = mkdtempSync(join(dirname(target), ".europass-"));
  const temporary = join(folder, "output.xml");
  try {
    const fd = openSync(temporary, "wx", 0o600);
    try {
      writeFileSync(fd, text, "utf8");
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    // Same-filesystem exclusive publish: readers never see a partial file,
    // and a concurrent writer cannot cause an existing CV to be overwritten.
    linkSync(temporary, target);
  } finally {
    rmSync(folder, {recursive:true, force:true});
  }
}
