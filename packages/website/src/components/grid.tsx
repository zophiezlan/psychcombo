import { Component, Fragment } from "preact";
import { displayname, pair_key, risk_to_bg } from "shared";

const STORAGE_KEY = "grid";
const DEFAULT_CHOSEN = ["alcohol", "cannabis-species", "cocaine", "ketamine"];
const CELL_REM = 9;
const CELL = "border-r border-b border-slate-400 p-1 align-middle break-words hyphens-auto";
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
    return (
      <div class="max-h-[80vh] overflow-auto border-2 border-slate-900 bg-white print:max-h-none print:overflow-visible">
        <table
          class="border-separate border-spacing-0 lg:text-lg md:text-md table-fixed text-sm"
          style={{ width: `max(100%, ${(psychs.length + 1) * CELL_REM}rem)` }}
          id="safety_grid"
        >
          <tbody>
            <tr class="topkey">
              <th class={`${CELL} sticky top-0 left-0 z-30 bg-white font-normal h-12`}>Grid</th>
              {psychs.map((item: string) => (
                <Fragment key={item}>
                  <th class={`${CELL} sticky top-0 z-20 bg-white font-normal`}>
                    <a
                      href={href([item])}
                      class="w-full block text-black font-medium h-full hover:no-underline underline"
                    >
                      {title([item], psych_data)}
                    </a>
                  </th>
                </Fragment>
              ))}
            </tr>
            {psychs.map((row: string) => (
              <Fragment key={row}>
                <tr>
                  <th class={`${CELL} sticky left-0 z-10 bg-white font-normal text-left h-12`}>
                    <a
                      href={href([row])}
                      class="w-full block text-black font-medium h-full hover:no-underline underline"
                    >
                      {title([row], psych_data)}
                    </a>
                  </th>
                  {psychs.map((col: string) => (
                    <Fragment key={col}>
                      <td
                        class={`${CELL} ${risk_to_bg(rating(ratings, row, col).risk) ?? "bg-white"}`}
                      >
                        {rating(ratings, row, col).low_confidence && (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke-width="1.5"
                            stroke="currentColor"
                            class="w-6 h-6, inline"
                          >
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                            />
                          </svg>
                        )}
                        <a
                          href={href([row, col])}
                          class="w-full block text-black font-medium h-full hover:no-underline underline"
                        >
                          {title([row, col], psych_data)}
                        </a>
                      </td>
                    </Fragment>
                  ))}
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
    this.setState({ checked_boxes });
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
              <div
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
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
            )}
            <input
              value={value}
              onInput={this.onInput}
              autocomplete="off"
              type="search"
              id="search-grid"
              class="w-full block text-black focus:ring-blue-500 focus:ring-blue-500 bg-gray-50 border border-gray-300 border-gray-600 focus:border-blue-50 focus:border-blue-500 p-4 pl-10 placeholder-gray-400 rounded-lg text-gray-900 text-sm print:hidden"
              placeholder="Search"
              required
            />
          </div>
        </form>
        <div class="flex flex-wrap items-center justify-between gap-3 mb-6 print:hidden">
          <div role="group" aria-label="Show" class="inline-flex rounded-lg border border-gray-400 overflow-hidden">
            {FILTERS.map(([key, label]) => (
              <button
                type="button"
                aria-pressed={filter === key}
                onClick={() => this.setState({ filter: key })}
                class={
                  "px-4 py-2 text-sm font-medium border-r border-gray-400 last:border-r-0 " +
                  (filter === key
                    ? "bg-gray-700 text-white"
                    : "bg-white text-gray-900 hover:bg-gray-100")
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
            class="px-4 py-2 text-sm font-medium rounded-lg border border-gray-400 bg-white text-gray-900 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-default disabled:hover:bg-white"
          >
            Reset grid
          </button>
        </div>
        <ul class="w-full gap-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 md:grid-cols-4 xl:grid-cols-7 2xl:grid-cols-8 print:hidden">
          {psychs.map((item: SearchDatum) => (
            <Fragment key={item.slug}>
              <li>
                <input
                  class="filter_check hidden peer"
                  id={item.slug}
                  type="checkbox"
                  value={item.slug}
                  name={item.slug}
                  checked={this.isChecked(item.slug)}
                  onClick={this.toggle}
                />
                <label
                  class="w-full rounded-lg bg-white border-2 border-gray-400 cursor-pointer hover:text-gray-300 inline-flex items-center justify-between p-5 peer-checked:bg-gray-600 peer-checked:border-blue-600 peer-checked:text-gray-300 peer-checked:text-gray-50 text-gray-1000"
                  for={item.slug}
                >
                  <div class="block">
                    <div class="w-full lg:text-lg font-semibold searchable-title text-md">
                      {item.displayname}
                    </div>
                    <img
                      alt={item.img_capt}
                      class="rounded-lg align-middle h-auto leading-none shadow-lg"
                      decoding="async"
                      loading="lazy"
                      {...item.img}
                    />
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
