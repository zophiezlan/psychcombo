export * from "./risk_info";
export function combo(list: Iterable<unknown> | null | undefined) {
  let subs = [...new Set(list)];
  subs.sort();
  if (subs[0] === "") {
    subs.shift();
  }
  return subs.join(" + ");
}

export function pair_key(list: Iterable<unknown>) {
  let slugs = [...new Set([...list].map((s) => linkify(String(s))))];
  return slugs.filter((s) => s !== "").sort().join("_");
}

const level_indexes = new WeakMap<object, Map<string, Map<string, string>>>();

function level_of(list: any, data: { [x: string]: any }, levels_key: string) {
  let key = pair_key(list);
  if (!key.includes("_")) {
    return "na";
  }
  let by_levels = level_indexes.get(data);
  if (!by_levels) {
    by_levels = new Map();
    level_indexes.set(data, by_levels);
  }
  let index = by_levels.get(levels_key);
  if (!index) {
    index = new Map();
    for (let level of data[levels_key]) {
      for (let candidate of data[level]) {
        let candidate_key = pair_key(candidate);
        if (candidate_key.includes("_") && !index.has(candidate_key)) {
          index.set(candidate_key, level);
        }
      }
    }
    by_levels.set(levels_key, index);
  }
  return index.get(key) ?? "unknown";
}

export function risk(list: any, data: { [x: string]: any }) {
  return level_of(list, data, "risk_levels");
}

export function confidence(list: any, data: { [x: string]: any }) {
  if (risk(list, data) === "unknown") {
    return "unknown";
  }
  return level_of(list, data, "conf_levels");
}
function strip_weird_chars(str: string) {
  return str.replaceAll("/", "-").replaceAll(" ", "-");
}
export function linkify(str: string) {
  return strip_weird_chars(str).replaceAll("-+-", "_").toLowerCase();
}

export function drug_css_prefix(str: any) {
  return "drug_" + strip_weird_chars(str);
}

export function risk_to_bg(risk: string | number) {
  const map = {
    SR: "bg-rose-300",
    GR: "bg-orange-300",
    MR: "bg-yellow-100",
    LRS: "bg-cyan-100",
    LRD: "bg-violet-300",
    LRNS: "bg-blue-200",
    unknown: "bg-slate-300 bg-stripes",
  } as any;
  return map[risk];
}
export interface Entry {
  title: string;
  terms: string;
}
export function displayname(
  entry: { [x: string]: string; title: string },
  query: any
) {
  if (entry.title.toLowerCase().includes(query)) {
    return entry.title;
  } else {
    for (let word of entry["terms"].split(",")) {
      if (word.toLowerCase().includes(query)) {
        return entry.title + ` (${word})`;
      }
    }
  }
}
