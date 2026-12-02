import {
  CONF_LABELS,
  RISK_LABELS,
  RISK_RANK,
  type Conf,
  type Ratings,
  type Risk,
} from "./model";

export interface Change {
  key: string;
  before?: string;
  after?: string;
  delta: number;
}

export interface RatingsDiff {
  riskLowered: Change[];
  riskRaised: Change[];
  riskTypeChanged: Change[];
  riskAdded: Change[];
  riskRemoved: Change[];
  confidenceChanged: Change[];
  confidenceAdded: Change[];
  confidenceRemoved: Change[];
}

const CONF_RANK: Record<Conf, number> = { HC: 3, MC: 2, LC: 1 };

export function diffRatings(before: Ratings, after: Ratings): RatingsDiff {
  const result: RatingsDiff = {
    riskLowered: [],
    riskRaised: [],
    riskTypeChanged: [],
    riskAdded: [],
    riskRemoved: [],
    confidenceChanged: [],
    confidenceAdded: [],
    confidenceRemoved: [],
  };
  const keys = [...new Set([...Object.keys(before.pairs), ...Object.keys(after.pairs)])].sort();
  for (const key of keys) {
    const b = before.pairs[key] ?? {};
    const a = after.pairs[key] ?? {};
    if (b.risk !== a.risk) {
      const change: Change = { key, before: b.risk, after: a.risk, delta: 0 };
      if (!b.risk) result.riskAdded.push(change);
      else if (!a.risk) result.riskRemoved.push(change);
      else {
        change.delta = RISK_RANK[a.risk] - RISK_RANK[b.risk];
        if (change.delta < 0) result.riskLowered.push(change);
        else if (change.delta > 0) result.riskRaised.push(change);
        else result.riskTypeChanged.push(change);
      }
    }
    if (b.confidence !== a.confidence) {
      const change: Change = { key, before: b.confidence, after: a.confidence, delta: 0 };
      if (!b.confidence) result.confidenceAdded.push(change);
      else if (!a.confidence) result.confidenceRemoved.push(change);
      else {
        change.delta = CONF_RANK[a.confidence] - CONF_RANK[b.confidence];
        result.confidenceChanged.push(change);
      }
    }
  }
  result.riskLowered.sort((x, y) => x.delta - y.delta);
  result.riskRaised.sort((x, y) => y.delta - x.delta);
  return result;
}

const SECTIONS: [keyof RatingsDiff, string, boolean][] = [
  ["riskLowered", "Risk lowered", true],
  ["riskRemoved", "Risk rating removed", true],
  ["riskRaised", "Risk raised", true],
  ["riskTypeChanged", "Low-risk type changed", true],
  ["riskAdded", "Risk rating added", false],
  ["confidenceChanged", "Confidence changed", true],
  ["confidenceRemoved", "Confidence removed", false],
  ["confidenceAdded", "Confidence added", false],
];

function label(code: string | undefined): string {
  if (!code) return "none";
  return RISK_LABELS[code as Risk] ?? CONF_LABELS[code as Conf] ?? code;
}

export function diffSummary(diff: RatingsDiff): string[] {
  return SECTIONS.map(([key, title]) => `${title}: ${diff[key].length}`);
}

export function diffMarkdown(
  diff: RatingsDiff,
  before: Ratings,
  after: Ratings,
  beforeName: string,
  afterName: string,
): string {
  const name = (slug: string) => after.substances[slug] ?? before.substances[slug] ?? slug;
  const pairName = (key: string) => key.split("_").map(name).join(" + ");
  const lines = [
    "# Ratings diff",
    "",
    `Before: \`${beforeName}\``,
    `After: \`${afterName}\``,
    "",
    "| Change | Pairs |",
    "| --- | ---: |",
    ...SECTIONS.map(([key, title]) => `| ${title} | ${diff[key].length} |`),
    "",
  ];
  for (const [key, title, open] of SECTIONS) {
    const changes = diff[key];
    if (!changes.length) continue;
    const rows = [
      "| Pair | Before | After |",
      "| --- | --- | --- |",
      ...changes.map((c) => `| ${pairName(c.key)} | ${label(c.before)} | ${label(c.after)} |`),
    ];
    if (open) {
      lines.push(`## ${title} (${changes.length})`, "", ...rows, "");
    } else {
      lines.push(`## ${title} (${changes.length})`, "", `<details><summary>Show all ${changes.length}</summary>`, "", ...rows, "", "</details>", "");
    }
  }
  return lines.join("\n");
}
