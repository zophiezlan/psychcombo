import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { CONFIDENCE_INFO, confidence, linkify, pair_key, risk, RISK_CODES, RISK_INFO } from "../index";

const load = (file: string) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));

const risks = load("risks.json");
const psychoactives: { slug: string }[] = load("psychoactives.json");
const combos: { slug: string }[] = load("combos.json");
const slugs = psychoactives.map((p) => p.slug);

function appPairs(): [string, string][] {
  const out: [string, string][] = [];
  for (let i = 0; i < slugs.length; i++) {
    for (let j = i + 1; j < slugs.length; j++) out.push([slugs[i], slugs[j]]);
  }
  return out;
}

function levelsByPair(levelsKey: string): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const level of risks[levelsKey]) {
    for (const pair of risks[level]) {
      const key = pair_key(pair);
      if (!out.has(key)) out.set(key, new Set());
      out.get(key)!.add(level);
    }
  }
  return out;
}

function conflicts(levelsKey: string): string[] {
  return [...levelsByPair(levelsKey)]
    .filter(([, levels]) => levels.size > 1)
    .map(([key, levels]) => `${key}: ${[...levels].join(", ")}`);
}

describe("rating lookup", () => {
  test("gives the same rating whichever order a pair is in", () => {
    const mismatched = appPairs().filter(
      ([a, b]) => risk([a, b], risks) !== risk([b, a], risks) || confidence([a, b], risks) !== confidence([b, a], risks),
    );
    assert.deepEqual(mismatched, []);
  });

  test("matches names regardless of case and spacing", () => {
    assert.equal(risk(["Alcohol", "Cannabis species"], risks), risk(["alcohol", "cannabis-species"], risks));
    assert.notEqual(risk(["alcohol", "cannabis-species"], risks), "unknown");
  });

  test("treats a substance paired with itself as not applicable", () => {
    assert.equal(risk(["alcohol", "alcohol"], risks), "na");
    assert.equal(risk(["alcohol"], risks), "na");
  });

  test("reports an unrated pair as unknown", () => {
    assert.equal(risk(["alcohol", "not-a-substance"], risks), "unknown");
    assert.equal(confidence(["alcohol", "not-a-substance"], risks), "unknown");
    assert.ok(RISK_INFO.unknown);
  });

  test("resolves every app pair to a risk the app can display", () => {
    const shown = new Set<string>([...RISK_CODES, "unknown"]);
    const bad = appPairs().filter((pair) => !shown.has(risk(pair, risks)) || !RISK_INFO[risk(pair, risks)]);
    assert.deepEqual(bad, []);
  });
});

describe("shipped ratings", () => {
  test("uses only risk levels the app knows", () => {
    assert.deepEqual(risks.risk_levels.filter((l: string) => !RISK_INFO[l]), []);
  });

  test("uses only confidence levels the app knows", () => {
    assert.deepEqual(risks.conf_levels.filter((l: string) => !CONFIDENCE_INFO[l]), []);
  });

  test("never gives a pair two different risk ratings", () => {
    assert.deepEqual(conflicts("risk_levels"), [], "the lookup shows whichever level is listed first, which may not be the most severe");
  });

  test("never gives a pair two different confidence ratings", () => {
    assert.deepEqual(conflicts("conf_levels"), []);
  });

  test("never rates a substance against itself", () => {
    const self = [...risks.risk_levels, ...risks.conf_levels].flatMap((level: string) =>
      risks[level].filter((pair: string[]) => !pair_key(pair).includes("_")).map((pair: string[]) => `${level}: ${pair.join(" + ")}`),
    );
    assert.deepEqual(self, [], "a self-pair is never shown, so it may be a typo for another pair");
  });
});

describe("author's ratings", () => {
  const expected: [string, string, string][] = [
    ["5-MeO-DMT", "MAOIs", "SR"],
    ["MAOIs", "MDMA", "SR"],
    ["Amphetamines", "MAOIs", "GR"],
    ["Benzodiazepines", "GBL", "SR"],
    ["Alcohol", "Benzodiazepines", "SR"],
    ["Alcohol", "Opioids", "SR"],
    ["Benzodiazepines", "Opioids", "SR"],
    ["Beta blockers", "ACE inhibitors / ARBs", "GR"],
    ["Alcohol", "Cannabis species", "LRS"],
    ["LSD", "Psilocybe species", "LRS"],
    ["Caffeine", "Nicotine", "LRS"],
    ["GHB", "Opioids", "SR"],
    ["Alcohol", "GHB", "SR"],
    ["MAOIs", "SSRIs", "SR"],
    ["SSRIs", "Tramadol", "SR"],
    ["Cannabis species", "Ketamine", "LRS"],
    ["Cocaine", "Ketamine", "MR"],
    ["Insulin", "Metformin", "MR"],
  ];

  test("keeps known ratings on the pairs they were given to", () => {
    const wrong = expected
      .filter(([a, b, level]) => risk([a, b], risks) !== level)
      .map(([a, b, level]) => `${a} + ${b}: expected ${level}, got ${risk([a, b], risks)}`);
    assert.deepEqual(wrong, [], "ratings may have been shifted onto neighbouring pairs");
  });

  test("gives no confidence to a pair without a risk rating", () => {
    const bad = appPairs().filter((pair) => risk(pair, risks) === "unknown" && confidence(pair, risks) !== "unknown");
    assert.deepEqual(bad, []);
  });
});

describe("app data", () => {
  test("has a substance for every rated drug and a rated drug for every substance", () => {
    const drugs = risks.drugs.map(linkify).sort();
    assert.deepEqual([...slugs].sort(), drugs);
  });

  test("names combo pages after two known substances in sorted order", () => {
    const known = new Set(slugs);
    const bad = combos
      .map((c) => c.slug)
      .filter((slug) => {
        const parts = slug.split("_");
        return parts.length !== 2 || !parts.every((p) => known.has(p)) || pair_key(parts) !== slug;
      });
    assert.deepEqual(bad, []);
  });
});
