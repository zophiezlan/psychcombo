const files = import.meta.glob<string>("/src/assets/structures/*.svg", {
  query: "?raw",
  import: "default",
  eager: true,
});

const by_slug = new Map(
  Object.entries(files).map(([file, svg]) => [file.replace(/^.*\/(.+)\.svg$/, "$1"), svg]),
);

export function structure_svg(slug: string): string | undefined {
  return by_slug.get(slug);
}

export function card_structure(entry: {
  id: string;
  data: { structure?: { replaces_image?: boolean } };
}): string | undefined {
  return entry.data.structure?.replaces_image ? by_slug.get(entry.id) : undefined;
}
