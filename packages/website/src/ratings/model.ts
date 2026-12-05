import fs from "fs";
import path from "path";
import YAML from "yaml";
import { linkify } from "shared";

export const RISK_CODES = ["SR", "GR", "MR", "LRS", "LRD", "LRNS"] as const;
export const CONF_CODES = ["HC", "MC", "LC"] as const;
export type Risk = (typeof RISK_CODES)[number];
export type Conf = (typeof CONF_CODES)[number];

export const RISK_LABELS: Record<Risk, string> = {
  SR: "Significant risk",
  GR: "Greater risk",
  MR: "Minor risk",
  LRS: "Low risk synergy",
  LRD: "Low risk decrease",
  LRNS: "Low risk no synergy",
};

export const RISK_RANK: Record<Risk, number> = {
  SR: 4,
  GR: 3,
  MR: 2,
  LRS: 1,
  LRD: 1,
  LRNS: 1,
};

export const CONF_LABELS: Record<Conf, string> = {
  HC: "High confidence",
  MC: "Medium confidence",
  LC: "Low confidence",
};

export interface Issue {
  level: "error" | "warning";
  check: string;
  message: string;
}

export interface Rating {
  risk?: Risk;
  confidence?: Conf;
}

export interface Ratings {
  substances: Record<string, string>;
  pairs: Record<string, Rating>;
}

export interface PairSource {
  source: string;
  names: Record<string, string>;
  codes: Map<string, string>;
  issues: Issue[];
}

export interface Page {
  slug: string;
  title: string;
  familyMembers: string[];
}

export function pairKey(a: string, b: string): string {
  return [a, b].sort().join("_");
}

export function splitKey(key: string): [string, string] {
  const [a, b] = key.split("_");
  return [a, b];
}

function addCode(
  out: PairSource,
  a: string,
  b: string,
  code: string,
  validCodes: readonly string[],
  where: string,
) {
  const sa = linkify(a);
  const sb = linkify(b);
  if (!validCodes.includes(code)) {
    out.issues.push({
      level: "error",
      check: "invalid-code",
      message: `${out.source}: "${code}" is not a valid code for ${a} + ${b} (${where})`,
    });
    return;
  }
  if (sa === sb) {
    out.issues.push({
      level: "error",
      check: "self-pair",
      message: `${out.source}: ${a} is paired with itself (${where})`,
    });
    return;
  }
  out.names[sa] ??= a;
  out.names[sb] ??= b;
  const key = pairKey(sa, sb);
  const existing = out.codes.get(key);
  if (existing && existing !== code) {
    out.issues.push({
      level: "error",
      check: "conflict",
      message: `${out.source}: ${a} + ${b} is rated both ${existing} and ${code} (${where})`,
    });
    return;
  }
  out.codes.set(key, code);
}

export function parseMatrixTsv(
  file: string,
  validCodes: readonly string[],
): PairSource {
  const out: PairSource = { source: file, names: {}, codes: new Map(), issues: [] };
  const rows = fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/)
    .map((line) => line.split("\t"));
  const header = rows[0].slice(1).map((s) => s.trim());
  const seen = new Set<string>();
  for (const name of header) {
    if (!name) continue;
    if (seen.has(linkify(name))) {
      out.issues.push({
        level: "error",
        check: "duplicate-name",
        message: `${file}: ${name} appears twice in the header row`,
      });
    }
    seen.add(linkify(name));
    out.names[linkify(name)] ??= name;
  }
  for (let i = 1; i < rows.length; i++) {
    const rowName = (rows[i][0] ?? "").trim();
    if (!rowName) break;
    if (!seen.has(linkify(rowName))) {
      out.issues.push({
        level: "error",
        check: "unknown-name",
        message: `${file}: row ${i + 1} (${rowName}) is not in the header row`,
      });
      continue;
    }
    for (let j = 1; j < rows[i].length; j++) {
      const colName = header[j - 1];
      const code = (rows[i][j] ?? "").trim();
      if (!code || !colName || code === rowName || code === colName) continue;
      if (linkify(rowName) === linkify(colName)) continue;
      addCode(out, rowName, colName, code, validCodes, `row ${i + 1}, column ${j + 1}`);
    }
  }
  return out;
}

export function parsePairLists(
  file: string,
  levelsKey: string,
  toCode: (level: string) => string,
  validCodes: readonly string[],
): PairSource {
  const out: PairSource = { source: file, names: {}, codes: new Map(), issues: [] };
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const name of json.drugs ?? []) out.names[linkify(name)] ??= name;
  for (const level of json[levelsKey] ?? []) {
    for (const pair of json[level] ?? []) {
      if (!Array.isArray(pair) || pair.length !== 2) {
        out.issues.push({
          level: "error",
          check: "malformed-pair",
          message: `${file}: ${JSON.stringify(pair)} under ${level} is not a pair`,
        });
        continue;
      }
      addCode(out, pair[0], pair[1], toCode(level), validCodes, level);
    }
  }
  return out;
}

export function combineRatings(risk: PairSource, conf: PairSource): Ratings {
  const substances: Record<string, string> = { ...conf.names, ...risk.names };
  const pairs: Record<string, Rating> = {};
  for (const [key, code] of risk.codes) {
    (pairs[key] ??= {}).risk = code as Risk;
  }
  for (const [key, code] of conf.codes) {
    (pairs[key] ??= {}).confidence = code as Conf;
  }
  const sorted: Record<string, Rating> = {};
  for (const key of Object.keys(pairs).sort()) sorted[key] = pairs[key];
  return { substances, pairs: sorted };
}

export function loadLegacyRisks(file: string): { ratings: Ratings; issues: Issue[] } {
  const labelToConf = Object.fromEntries(
    Object.entries(CONF_LABELS).map(([code, label]) => [label, code]),
  );
  const risk = parsePairLists(file, "risk_levels", (l) => l, RISK_CODES);
  const conf = parsePairLists(file, "conf_levels", (l) => labelToConf[l] ?? l, CONF_CODES);
  return { ratings: combineRatings(risk, conf), issues: [...risk.issues, ...conf.issues] };
}

export function withConfidence(
  json: Record<string, unknown>,
  ratings: Ratings,
): Record<string, unknown> {
  const levels = (json.conf_levels as string[] | undefined) ?? CONF_CODES.map((c) => CONF_LABELS[c]);
  const lists: Record<string, [string, string][]> = Object.fromEntries(levels.map((l) => [l, []]));
  for (const [key, rating] of Object.entries(ratings.pairs)) {
    if (!rating.confidence) continue;
    const [a, b] = splitKey(key);
    (lists[CONF_LABELS[rating.confidence]] ??= []).push([ratings.substances[a], ratings.substances[b]]);
  }
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(json)) {
    out[key] = key in lists ? lists[key] : value;
  }
  out.conf_levels = [...new Set([...levels, ...Object.keys(lists)])];
  for (const [level, pairs] of Object.entries(lists)) out[level] ??= pairs;
  return out;
}

export function withRisk(
  json: Record<string, unknown>,
  ratings: Ratings,
): Record<string, unknown> {
  const levels = (json.risk_levels as string[] | undefined) ?? [...RISK_CODES];
  const lists: Record<string, [string, string][]> = Object.fromEntries(levels.map((l) => [l, []]));
  for (const [key, rating] of Object.entries(ratings.pairs)) {
    if (!rating.risk) continue;
    const [a, b] = splitKey(key);
    (lists[rating.risk] ??= []).push([ratings.substances[a], ratings.substances[b]]);
  }
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(json)) {
    out[key] = key in lists ? lists[key] : value;
  }
  out.risk_levels = [...new Set([...levels, ...Object.keys(lists)])];
  for (const [level, pairs] of Object.entries(lists)) out[level] ??= pairs;
  return out;
}

function frontmatter(text: string): Record<string, unknown> {
  const match = text.replace(/^﻿/, "").match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return match ? (YAML.parse(match[1]) ?? {}) : {};
}

export function loadPages(dir: string): Page[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const fm = frontmatter(fs.readFileSync(path.join(dir, f), "utf8"));
      return {
        slug: f.replace(/\.mdx$/, ""),
        title: String(fm.title ?? ""),
        familyMembers: (fm.family_members as string[] | undefined) ?? [],
      };
    });
}

export function loadComboSlugs(dir: string): string[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => f.replace(/\.mdx$/, ""));
}

export function familyGroups(pages: Page[]): Map<string, string[]> {
  const slugs = new Set(pages.map((p) => p.slug));
  const groups = new Map<string, string[]>();
  for (const page of pages) {
    const members = page.familyMembers
      .map((m) => linkify(m.split(/[;,(]/)[0].trim()))
      .filter((s) => s !== page.slug && slugs.has(s));
    if (members.length) groups.set(page.slug, [...new Set(members)]);
  }
  return groups;
}
