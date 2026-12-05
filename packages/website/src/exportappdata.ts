import { promises as fs } from "fs";
import path from "path";
import sharp from "sharp";
import YAML from "yaml";
import { linkify } from "shared";

const root = process.cwd();
const sharedPath = path.join(root, "..", "shared");
const imagesPath = path.join(root, "..", "mobile", "assets", "images", "_astro");
const IMAGE_WIDTH = 480;

function split(text: string): { data: any; body: string } {
  const match = text.trimStart().match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error("missing frontmatter");
  return { data: YAML.parse(match[1]), body: match[2].replace(/\r\n/g, "\n").trim() };
}

async function readCollection(name: string) {
  const dir = path.join(root, "src", "content", name);
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".mdx")).sort();
  return Promise.all(
    files.map(async (f) => ({ slug: f.replace(/\.mdx$/, ""), ...split(await fs.readFile(path.join(dir, f), "utf8")) })),
  );
}

async function writeJson(file: string, value: unknown) {
  await fs.writeFile(path.join(sharedPath, file), JSON.stringify(value, null, 1) + "\n");
}

async function main() {
  const risks = JSON.parse(await fs.readFile(path.join(root, "public", "risks.json"), "utf8"));
  const order = new Map<string, number>(risks.drugs.map((d: string, i: number) => [linkify(d), i]));
  const psychs = (await readCollection("psychoactives")).sort(
    (a, b) => (order.get(a.slug) ?? 1e6) - (order.get(b.slug) ?? 1e6) || a.slug.localeCompare(b.slug),
  );

  const structures: Record<string, string> = {};
  const images: string[] = [];
  const out = [];
  for (const { slug, data } of psychs) {
    const { image_location, structure, ...rest } = data;
    const svgPath = path.join(root, "src", "assets", "structures", `${slug}.svg`);
    const svg = structure ? await fs.readFile(svgPath, "utf8") : undefined;
    if (svg) {
      structures[slug] = svg
        .replace(/\s(xmlns:rdkit|xmlns:xlink|xml:space|version|baseProfile|class|role|aria-label)='[^']*'/g, "")
        .replace(/\s+/g, " ");
    }
    const photo = !structure?.replaces_image;
    if (photo) {
      const name = `i_${slug.replaceAll("-", "_")}.jpg`;
      await sharp(path.join(root, image_location.replace(/^\//, "")))
        .resize({ width: IMAGE_WIDTH, withoutEnlargement: true })
        .flatten({ background: "#ffffff" })
        .jpeg({ quality: 80, mozjpeg: true })
        .toFile(path.join(imagesPath, name));
      images.push(name);
    }
    out.push({
      slug,
      data: {
        ...rest,
        image_caption: photo ? rest.image_caption : undefined,
        has_photo: photo,
        structure: structure && {
          pubchem_cid: structure.pubchem_cid,
          formula: structure.formula,
          name: structure.name,
          note: structure.note,
          replaces_image: structure.replaces_image ?? false,
        },
      },
    });
  }

  const combos = (await readCollection("combos")).map(({ slug, data, body }) => ({ slug, title: data.title, body }));

  await writeJson("psychoactives.json", out);
  await writeJson("combos.json", combos);
  await writeJson("structures.json", structures);
  await fs.copyFile(path.join(root, "public", "risks.json"), path.join(sharedPath, "risks.json"));

  const keep = new Set(images);
  const stale = (await fs.readdir(imagesPath)).filter((f) => !keep.has(f));
  console.log(`Wrote ${out.length} psychoactives, ${combos.length} combos, ${Object.keys(structures).length} structures and ${images.length} images`);
  if (stale.length) console.log(`Images no longer used by the app (delete them):\n  ${stale.join("\n  ")}`);
}

main();
