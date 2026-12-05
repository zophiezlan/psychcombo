import { Component, Fragment } from "preact";
import { displayname, pair_key, risk_to_bg } from "shared";
import { LOW_CONFIDENCE_ICON, RISK_INFO } from "@src/risk_info";

const STORAGE_KEY = "grid";
const DEFAULT_CHOSEN = ["alcohol", "cannabis-species", "cocaine", "ketamine"];
const CELL = "border-r border-b border-slate-400 p-1 align-middle break-words hyphens-auto dark:border-slate-600";
const FILTERS = [
  ["all", "All"],
  ["compound", "Compounds"],
  ["natural", "Natural sources"],
] as const;
type Filter = (typeof FILTERS)[number][0];

interface Rating {
  risk: string;
  low_confidence: boolean;
}

function parse_ratings(encoded: string): Map<string, Rating> {
  let out = new Map<string, Rating>();
  for (let entry of encoded.split(",")) {
    let [key, code = ""] = entry.split(":");
    if (!key) continue;
    out.set(key, {
      risk: code.replace("!", "") || "unknown",
      low_confidence: code.endsWith("!"),
    });
  }
  return out;
}

function rating(ratings: Map<string, Rating>, a: string, b: string): Rating {
  if (a === b) {
    return { risk: "na", low_confidence: false };
  }
  return ratings.get(pair_key([a, b])) ?? { risk: "unknown", low_confidence: false };
}

interface SearchDatum {
  slug: string;
  title: string;
  family_members?: string[];
  aka?: string[];
  url?: string;
  displayname?: string;
  terms: string;
  [key: string]: any;
}

interface SearchDataMap {
  [slug: string]: SearchDatum;
}

function search(
  data: SearchDataMap,
  query: string,
  slugs: string[],
  chosen: string[]
): SearchDatum[] {
  query = query.toLowerCase();
  function populate_item(datum: SearchDatum): void {
    datum["url"] = "/psychoactives/" + datum.slug + "/";
    datum["displayname"] = displayname(datum, query);
  }

  let out: SearchDatum[] = [];
  if (query == "") {
    for (let choice of chosen) {
      let datum = data[choice];
      if (!datum) {
        console.debug(choice);
      } else {
        populate_item(datum);
        out.push(datum);
      }
    }
  }
  for (let slug of slugs) {
    if (!chosen.includes(slug) || query != "") {
      let datum = data[slug];
      if (!datum){
        throw `missing: ${slug}`
      }
      datum["terms"] = [datum.title]
        .concat(datum.family_members || [])
        .concat(datum.aka || [])
        .join(",");
      if (datum.terms.toLowerCase().includes(query)) {
        populate_item(datum);
        out.push(datum);
      }
    }
  }
  return out;
}

interface HrefItems extends Array<string> {}

function href(items: HrefItems): string {
  let subs: string[] = [...new Set(items)];
  subs.sort();
  if (subs.length == 1) {
    return `/psychoactives/${subs[0]}/`;
  } else {
    return `/combos/${subs[0]}_${subs[1]}/`;
  }
}

interface PsychDataItem {
  title: string;
  [key: string]: any;
}

interface PsychDataMap {
  [slug: string]: PsychDataItem;
}

function title(items: string[], psych_data: PsychDataMap): string {
  let subs = [...new Set(items)];
  subs.sort();
  if (subs.length == 1) {
    return psych_data[subs[0] as string].title;
  } else {
    return `${psych_data[items[0]].title} + ${psych_data[items[1]].title}`;
  }
}

interface GridTableProps {
  chosen: string[];
  ordering: string[];
  ratings: Map<string, Rating>;
  psych_data: { [key: string]: any };
}
interface GridTableState {
  value: string;
  checked_boxes: string[];
}

class GridTable extends Component<GridTableProps, GridTableState> {
  render(
    i: {
      chosen: string[];
      ordering: string[];
      ratings: Map<string, Rating>;
      psych_data: { [key: string]: any };
    },
    {}: {}
  ): preact.ComponentChild {
    let chosen: string[] = i.chosen;
    let ordering: string[] = i.ordering;
    let ratings = i.ratings;
    let psych_data: { [key: string]: any } = i.psych_data;
    let psychs: string[] = [];
    for (let ord of ordering) {
      if (chosen.includes(ord)) {
        psychs.push(ord);
      }
    }
    let head_cell = `${CELL} sticky bg-white dark:bg-slate-900 font-normal`;
    let head_link = "flex h-full w-full items-center justify-center font-medium text-black underline hover:no-underline dark:text-slate-100";
    return (
      <div class="relative max-h-[75vh] overflow-auto border-2 border-slate-900 bg-white [--cell:3.75rem] [--head:6rem] sm:[--cell:9rem] sm:[--head:9rem] dark:border-slate-500 dark:bg-slate-900 print:max-h-none print:overflow-visible">
        <table
          class="border-separate border-spacing-0 table-fixed text-sm lg:text-lg max-sm:text-[11px] max-sm:leading-tight"
          style={{ width: `max(100%, calc(var(--head) + ${psychs.length} * var(--cell)))` }}
          id="safety_grid"
        >
          <caption class="sr-only">Risk of combining each pair of chosen psychoactives</caption>
          <tbody>
            <tr class="topkey">
              <th class={`${head_cell} top-0 left-0 z-30 h-12 w-[var(--head)]`}>Grid</th>
              {psychs.map((item: string) => (
                <Fragment key={item}>
                  <th class={`${head_cell} top-0 z-20 w-[var(--cell)]`}>
                    <a href={href([item])} class={head_link}>
                      {title([item], psych_data)}
                    </a>
                  </th>
                </Fragment>
              ))}
            </tr>
            {psychs.map((row: string) => (
              <Fragment key={row}>
                <tr>
                  <th class={`${head_cell} left-0 z-10 h-12 text-center`}>
                    <a href={href([row])} class={head_link}>
                      {title([row], psych_data)}
                    </a>
                  </th>
                  {psychs.map((col: string) => {
                    let r = rating(ratings, row, col);
                    let info = RISK_INFO[r.risk];
                    let name = title([row, col], psych_data);
                    return (
                      <Fragment key={col}>
                        <td
                          class={`${CELL} ${risk_to_bg(r.risk) ?? "bg-white dark:bg-slate-900 dark:text-slate-100"} text-black`}
                        >
                          <a
                            href={href([row, col])}
                            aria-label={info ? `${name}: ${info.label}${r.low_confidence ? ", low confidence" : ""}` : name}
                            class="flex h-10 items-center justify-center gap-0.5 text-current sm:hidden"
                          >
                            {info && <span class="h-5 w-5" dangerouslySetInnerHTML={{ __html: info.icon }} />}
                            {r.low_confidence && <span class="h-4 w-4" dangerouslySetInnerHTML={{ __html: LOW_CONFIDENCE_ICON }} />}
                            {!info && "—"}
                          </a>
                          <span class="hidden sm:block text-center">
                            {(info || r.low_confidence) && (
                              <span class="flex justify-center gap-0.5">
                                {info && <span class="h-6 w-6" dangerouslySetInnerHTML={{ __html: info.icon }} />}
                                {r.low_confidence && (
                                  <span
                                    class="h-6 w-6"
                                    title="Low confidence in this rating"
                                    dangerouslySetInnerHTML={{ __html: LOW_CONFIDENCE_ICON }}
                                  />
                                )}
                              </span>
                            )}
                            <a
                              href={href([row, col])}
                              class="block h-full w-full font-medium text-current underline hover:no-underline"
                            >
                              {name}
                              {info && (
                                <span class="sr-only">
                                  : {info.label}
                                  {r.low_confidence ? ", low confidence" : ""}
                                </span>
                              )}
                            </a>
                          </span>
                        </td>
                      </Fragment>
                    );
                  })}
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
}

interface GridProps {
  ordering: string[];
  ratings: string;
  psych_data: SearchDataMap;
}
interface GridState {
  value: string;
  checked_boxes: string[];
  filter: Filter;
}

export default class Grid extends Component<GridProps, GridState> {
  state: GridState = {
    value: "",
    checked_boxes: DEFAULT_CHOSEN,
    filter: "all",
  };

  ratings = parse_ratings(this.props.ratings);

  componentDidMount(): void {
    try {
      let saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
      if (saved && Array.isArray(saved.checked_boxes)) {
        let known = new Set(this.props.ordering);
        this.setState({
          checked_boxes: saved.checked_boxes.filter((s: string) => known.has(s)),
          value: typeof saved.value === "string" ? saved.value : "",
          filter: FILTERS.some(([f]) => f === saved.filter) ? saved.filter : "all",
        });
      }
    } catch {}
  }

  componentDidUpdate(): void {
    try {
      let { checked_boxes, value, filter } = this.state;
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ checked_boxes, value, filter }));
    } catch {}
  }

  reset = (): void => {
    this.setState({ checked_boxes: DEFAULT_CHOSEN, value: "", filter: "all" });
  };

  isDefault(): boolean {
    let { checked_boxes, value, filter } = this.state;
    return (
      value === "" &&
      filter === "all" &&
      checked_boxes.length === DEFAULT_CHOSEN.length &&
      DEFAULT_CHOSEN.every((s) => checked_boxes.includes(s))
    );
  }

  isChecked = (target: string): boolean => {
    return this.state.checked_boxes.includes(target);
  };

  onSubmit = (e: Event) => {
    e.preventDefault();
  };

  onInput = (e: Event): void => {
    const { value } = e.target as HTMLInputElement;
    this.setState({ value });
  };

  clearInput = (): void => {
    const value = "";
    this.setState({ value });
  };

  toggle = (e: Event): void => {
    let target: string = (e.target as HTMLElement).id;
    let checked: boolean = !this.state.checked_boxes.includes(target);
    let checked_boxes: string[] = JSON.parse(
      JSON.stringify(this.state.checked_boxes)
    );
    if (checked) {
      checked_boxes.push(target);
    } else {
      checked_boxes = checked_boxes.filter((item: string) => item !== target);
    }
    this.setState({ checked_boxes }, () => document.getElementById(target)?.focus());
  };

  render(i: GridProps, { value, filter }: GridState): preact.ComponentChild {
    let query = this.state.value;
    let ordering = i.ordering;
    let psychs: SearchDatum[] = search(
      i.psych_data,
      query,
      ordering,
      this.state.checked_boxes
    ).filter(
      (item) =>
        filter === "all" ||
        item.category === filter ||
        this.state.checked_boxes.includes(item.slug)
    );
    return (
      <Fragment>
        <span class="print:break-after-page"></span>
        <GridTable
          chosen={this.state.checked_boxes}
          psych_data={i.psych_data}
          ratings={this.ratings}
          ordering={ordering}
        />
        <form class="my-6" onSubmit={this.onSubmit}>
          <label
            for="search-grid"
            class="mb-2 text-sm font-medium
          text-gray-900 sr-only text-white"
          >
            Search
          </label>
          <div class="relative w-full">
            {value == "" && (
              <div class="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none  print:hidden">
                <svg
                  class="w-5 h-5 stroke-gray-500"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  ></path>
                </svg>
              </div>
            )}
            {value != "" && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={this.clearInput}
                class="absolute inset-y-0 left-0 flex items-center pl-3 print:hidden"
              >
                <svg
                  class="w-6 h-6 stroke-gray-500"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke-width="1.5"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            )}
            <input
              value={value}
              onInput={this.onInput}
              autocomplete="off"
              type="search"
              id="search-grid"
              class="w-full block bg-gray-50 border border-gray-400 focus:ring-blue-500 focus:border-blue-500 p-4 pl-10 placeholder-gray-500 rounded-lg text-gray-900 text-sm dark:bg-slate-800 dark:border-slate-600 dark:text-slate-100 dark:placeholder-slate-400 print:hidden"
              placeholder="Search"
              required
            />
          </div>
        </form>
        <div class="flex flex-wrap items-center justify-between gap-3 mb-6 print:hidden">
          <div role="group" aria-label="Show" class="inline-flex rounded-lg border border-gray-400 overflow-hidden dark:border-slate-600">
            {FILTERS.map(([key, label]) => (
              <button
                type="button"
                aria-pressed={filter === key}
                onClick={() => this.setState({ filter: key })}
                class={
                  "px-4 py-2 text-sm font-medium border-r border-gray-400 last:border-r-0 dark:border-slate-600 " +
                  (filter === key
                    ? "bg-gray-700 text-white dark:bg-slate-200 dark:text-slate-900"
                    : "bg-white text-gray-900 hover:bg-gray-100 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700")
                }
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={this.reset}
            disabled={this.isDefault()}
            class="px-4 py-2 text-sm font-medium rounded-lg border border-gray-400 bg-white text-gray-900 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-default disabled:hover:bg-white dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 dark:disabled:hover:bg-slate-800"
          >
            Reset grid
          </button>
        </div>
        <ul class="w-full gap-3 sm:gap-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 md:grid-cols-4 xl:grid-cols-7 2xl:grid-cols-8 print:hidden">
          {psychs.map((item: SearchDatum) => (
            <Fragment key={item.slug}>
              <li>
                <input
                  class="filter_check sr-only peer"
                  id={item.slug}
                  type="checkbox"
                  value={item.slug}
                  name={item.slug}
                  checked={this.isChecked(item.slug)}
                  onClick={this.toggle}
                />
                <label
                  class="flex h-full w-full cursor-pointer flex-col gap-2 rounded-lg border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600 border-gray-300 bg-white p-3 text-gray-900 hover:border-gray-500 peer-checked:border-blue-600 peer-checked:bg-gray-700 peer-checked:text-white dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-400 dark:peer-checked:border-blue-400 dark:peer-checked:bg-blue-950"
                  for={item.slug}
                >
                  <div class="flex h-full flex-col gap-2">
                    <div class="w-full font-semibold leading-snug break-words hyphens-auto searchable-title text-sm sm:text-base lg:text-lg">
                      {item.displayname}
                    </div>
                    {item.structure ? (
                      <div
                        class="mt-auto aspect-[4/3] w-full p-1"
                        dangerouslySetInnerHTML={{ __html: item.structure }}
                      />
                    ) : (
                      <img
                        alt=""
                        class="mt-auto aspect-[4/3] w-full rounded-md bg-white object-contain p-1"
                        decoding="async"
                        loading="lazy"
                        {...item.img}
                      />
                    )}
                  </div>
                </label>
              </li>
            </Fragment>
          ))}
        </ul>
        <span class="print:break-after-page"></span>
      </Fragment>
    );
  }
}
