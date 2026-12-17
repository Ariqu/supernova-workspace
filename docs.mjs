import { readFileSync, writeFileSync } from "node:fs";
import { catalog, groups } from "./catalog.mjs";
const marker = "<!-- commands -->";
const file = new URL("./README.md", import.meta.url);
const [intro] = readFileSync(file, "utf8").split(marker);
const table = groups
  .map((group) =>
    [
      "### " + group,
      "",
      "| Polecenie | Działanie |",
      "|---|---|",
      ...catalog
        .filter((c) => c.group === group)
        .map(
          (c) =>
            "| " +
            String.fromCharCode(96) +
            c.usage +
            String.fromCharCode(96) +
            " | " +
            c.description +
            " |",
        ),
    ].join("\n"),
  )
  .join("\n\n");
writeFileSync(file, intro.trimEnd() + "\n\n" + marker + "\n\n" + table + "\n");
