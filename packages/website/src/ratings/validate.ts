import {
  familyGroups,
  pairKey,
  RISK_LABELS,
  RISK_RANK,
  type Issue,
  type Page,
  type Ratings,
} from "./model";

export interface Coverage {
  pairs: number;
  missingRisk: string[];
  missingConfidence: string[];
}

export function checkCombos(comboSlugs: string[], pages: Page[]): Issue[] {
  const slugs = new Set(pages.map((p) => p.slug));
  const issues: Issue[] = [];
  for (const combo of comboSlugs) {
    const parts = combo.split("_");
    if (parts.length !== 2) {
      issues.push({
        level: "error",
        check: "combo-filename",
        message: `${combo}.mdx does not have exactly two substance IDs`,
      });
      continue;
    }
    const unknown = parts.filter((p) => !slugs.has(p));
    if (unknown.length) {
      issues.push({
        level: "error",
        check: "combo-filename",
        message: `${combo}.mdx uses unknown substance ID ${unknown.join(", ")}`,
      });
      continue;
    }
    if (pairKey(parts[0], parts[1]) !== combo) {
      issues.push({
        level: "error",
        check: "combo-filename",
        message: `${combo}.mdx is in the wrong order, rename it to ${pairKey(parts[0], parts[1])}.mdx`,
      });
    }
  }
  return issues;
}

export function checkSubstances(ratings: Ratings, pages: Page[]): Issue[] {
  const issues: Issue[] = [];
  const rated = new Set<string>();
  for (const [key, rating] of Object.entries(ratings.pairs)) {
    if (rating.risk) key.split("_").forEach((s) => rated.add(s));
  }
  const pageSlugs = new Set(pages.map((p) => p.slug));
  for (const page of pages) {
    if (!rated.has(page.slug)) {
      issues.push({
        level: "error",
        check: "unrated-page",
        message: `${page.slug} has a page but no risk ratings`,
      });
    }
  }
  for (const [slug, name] of Object.entries(ratings.substances)) {
    if (!pageSlugs.has(slug)) {
      issues.push({
        level: "warning",
        check: "rated-without-page",
        message: `${name} (${slug}) is rated but has no page`,
      });
    }
  }
  return issues;
}

export function coverage(ratings: Ratings, pages: Page[]): Coverage {
  const slugs = pages.map((p) => p.slug).sort();
  const result: Coverage = { pairs: 0, missingRisk: [], missingConfidence: [] };
  for (let i = 0; i < slugs.length; i++) {
    for (let j = i + 1; j < slugs.length; j++) {
      const key = pairKey(slugs[i], slugs[j]);
      result.pairs++;
      if (!ratings.pairs[key]?.risk) result.missingRisk.push(key);
      if (!ratings.pairs[key]?.confidence) result.missingConfidence.push(key);
    }
  }
  return result;
}

export function checkFamilies(ratings: Ratings, pages: Page[]): Issue[] {
  const issues: Issue[] = [];
  const name = (slug: string) => ratings.substances[slug] ?? slug;
  for (const [group, members] of familyGroups(pages)) {
    for (const member of members) {
      for (const page of pages) {
        const other = page.slug;
        if (other === group || other === member) continue;
        const groupRisk = ratings.pairs[pairKey(group, other)]?.risk;
        const memberRisk = ratings.pairs[pairKey(member, other)]?.risk;
        if (!groupRisk || !memberRisk) continue;
        if (RISK_RANK[memberRisk] >= RISK_RANK.MR && RISK_RANK[groupRisk] < RISK_RANK[memberRisk]) {
          issues.push({
            level: "warning",
            check: "family-consistency",
            message: `${name(group)} + ${name(other)} is ${RISK_LABELS[groupRisk]}, but ${name(member)} + ${name(other)} is ${RISK_LABELS[memberRisk]}`,
          });
        }
      }
    }
  }
  return issues;
}

export function validate(
  ratings: Ratings,
  pages: Page[],
  comboSlugs: string[],
  sourceIssues: Issue[],
): { issues: Issue[]; coverage: Coverage } {
  const cov = coverage(ratings, pages);
  const issues = [
    ...sourceIssues,
    ...checkCombos(comboSlugs, pages),
    ...checkSubstances(ratings, pages),
    ...checkFamilies(ratings, pages),
  ];
  return { issues, coverage: cov };
}

export function validationMarkdown(issues: Issue[], cov: Coverage, ratings: Ratings): string {
  const name = (slug: string) => ratings.substances[slug] ?? slug;
  const pairName = (key: string) => key.split("_").map(name).join(" + ");
  const pct = (n: number) => `${((100 * (cov.pairs - n)) / cov.pairs).toFixed(1)}%`;
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");
  const lines = [
    "# Ratings validation",
    "",
    `- Errors: **${errors.length}**`,
    `- Warnings: **${warnings.length}**`,
    `- Risk coverage: ${pct(cov.missingRisk.length)} of ${cov.pairs} pairs (${cov.missingRisk.length} missing)`,
    `- Confidence coverage: ${pct(cov.missingConfidence.length)} of ${cov.pairs} pairs (${cov.missingConfidence.length} missing)`,
    "",
  ];
  const checks = [...new Set(issues.map((i) => i.check))];
  for (const check of checks) {
    const group = issues.filter((i) => i.check === check);
    lines.push(`## ${check} (${group.length} ${group[0].level === "error" ? "errors" : "warnings"})`, "");
    for (const issue of group) lines.push(`- ${issue.message}`);
    lines.push("");
  }
  for (const [title, keys] of [
    ["Pairs missing a risk rating", cov.missingRisk],
    ["Pairs missing a confidence rating", cov.missingConfidence],
  ] as const) {
    if (!keys.length) continue;
    lines.push(`<details><summary>${title} (${keys.length})</summary>`, "");
    for (const key of keys) lines.push(`- ${pairName(key)}`);
    lines.push("", "</details>", "");
  }
  return lines.join("\n");
}
