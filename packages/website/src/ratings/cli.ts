import fs from "fs";
import path from "path";
import { diffMarkdown, diffRatings, diffSummary } from "./diff";
import {
  combineRatings,
  CONF_CODES,
  loadComboSlugs,
  loadLegacyRisks,
  loadPages,
  parseMatrixTsv,
  parsePairLists,
  RISK_CODES,
  withConfidence,
} from "./model";
import { validate, validationMarkdown } from "./validate";

const PATHS = {
  confidence: "tsv/conf-full.tsv",
  risk: "public/risks-only.json",
  current: "public/risks.json",
  pages: "src/content/psychoactives",
  combos: "src/content/combos",
  out: "reports",
};

function write(file: string, text: string) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  console.log(`Wrote ${file}`);
}

function main(command: string) {
  const risk = parsePairLists(PATHS.risk, "risk_levels", (l) => l, RISK_CODES);
  const confidence = parseMatrixTsv(PATHS.confidence, CONF_CODES);
  const ratings = combineRatings(risk, confidence);
  const sourceIssues = [...risk.issues, ...confidence.issues];
  let exitCode = 0;

  if (command === "build" || command === "all") {
    write(path.join(PATHS.out, "ratings.json"), JSON.stringify(ratings, null, 2) + "\n");
    console.log(
      `Built ${Object.keys(ratings.pairs).length} rated pairs for ${Object.keys(ratings.substances).length} substances (risk from ${PATHS.risk}, confidence from ${PATHS.confidence})`,
    );
  }

  if (command === "validate" || command === "all") {
    const pages = loadPages(PATHS.pages);
    const { issues, coverage } = validate(ratings, pages, loadComboSlugs(PATHS.combos), sourceIssues);
    write(path.join(PATHS.out, "validation.md"), validationMarkdown(issues, coverage, ratings));
    const errors = issues.filter((i) => i.level === "error");
    const warnings = issues.filter((i) => i.level === "warning");
    for (const issue of errors) console.error(`error   [${issue.check}] ${issue.message}`);
    const byCheck = new Map<string, number>();
    for (const w of warnings) byCheck.set(w.check, (byCheck.get(w.check) ?? 0) + 1);
    for (const [check, count] of byCheck) console.warn(`warning [${check}] ${count} (see validation.md)`);
    console.log(
      `${errors.length} errors, ${warnings.length} warnings; ${coverage.missingRisk.length} of ${coverage.pairs} pairs have no risk rating, ${coverage.missingConfidence.length} have no confidence rating`,
    );
    if (errors.length) exitCode = 1;
  }

  if (command === "diff" || command === "all") {
    const current = loadLegacyRisks(PATHS.current);
    const diff = diffRatings(current.ratings, ratings);
    write(
      path.join(PATHS.out, "ratings-diff.md"),
      diffMarkdown(diff, current.ratings, ratings, PATHS.current, `${PATHS.risk} + ${PATHS.confidence}`),
    );
    console.log(`Changes from ${PATHS.current}:`);
    for (const line of diffSummary(diff)) console.log(`  ${line}`);
  }

  if (command === "write-confidence") {
    const json = JSON.parse(fs.readFileSync(PATHS.current, "utf8"));
    write(PATHS.current, JSON.stringify(withConfidence(json, ratings), null, 2));
    console.log(`Replaced the confidence ratings in ${PATHS.current} with those from ${PATHS.confidence}`);
  }

  if (!["build", "validate", "diff", "all", "write-confidence"].includes(command)) {
    console.error("Usage: ratings [build|validate|diff|all|write-confidence]");
    exitCode = 2;
  }
  process.exit(exitCode);
}

main(process.argv[2] ?? "all");
