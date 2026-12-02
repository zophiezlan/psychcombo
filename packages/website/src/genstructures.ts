import { promises as fs } from "fs";
import path from "path";
import initRDKitModule from "@rdkit/rdkit";
import YAML from "yaml";

const contentPath = path.join(process.cwd(), "src", "content", "psychoactives");
const outPath = path.join(process.cwd(), "src", "assets", "structures");

const DRAW_OPTIONS = {
  width: 300,
  height: 225,
  bondLineWidth: 1.5,
  fixedBondLength: 30,
  minFontSize: 11,
  clearBackground: false,
  atomColourPalette: {
    7: [0.23, 0.51, 0.96],
    8: [0.94, 0.27, 0.27],
    9: [0.13, 0.7, 0.3],
    15: [0.92, 0.5, 0.1],
    16: [0.85, 0.65, 0.1],
    17: [0.13, 0.7, 0.3],
    35: [0.75, 0.35, 0.2],
    53: [0.62, 0.4, 0.95],
  },
};

function with_r_labels(RDKit: any, smiles: string): string {
  const dummies = smiles.split("*").length - 1;
  if (!dummies) return smiles;
  const mol = RDKit.get_mol(smiles);
  const atoms: { z?: number }[] = JSON.parse(mol.get_json()).molecules[0].atoms;
  mol.delete();
  let r = 0;
  const labels = atoms.map((a) => (a.z === 0 ? (dummies === 1 ? "R" : `R${++r}`) : ""));
  return `${smiles} |$${labels.join(";")}$|`;
}

async function main() {
  const RDKit = await initRDKitModule();
  RDKit.prefer_coordgen(true);
  await fs.rm(outPath, { recursive: true, force: true });
  await fs.mkdir(outPath, { recursive: true });
  let count = 0;
  for (const file of (await fs.readdir(contentPath)).filter((f) => f.endsWith(".mdx"))) {
    const text = await fs.readFile(path.join(contentPath, file), "utf-8");
    const data = YAML.parse(text.trimStart().split("---")[1]);
    const structure = data.structure;
    if (!structure) continue;
    const label = structure.note
      ? `General chemical structure of ${data.title}, where ${structure.note}`
      : `Chemical structure of ${structure.name ?? data.title}${structure.formula ? ` (${structure.formula})` : ""}`;
    const mol = RDKit.get_mol(with_r_labels(RDKit, structure.smiles));
    if (!mol) throw new Error(`${file}: RDKit could not parse SMILES ${structure.smiles}`);
    const svg = mol
      .get_svg_with_highlights(JSON.stringify(DRAW_OPTIONS))
      .replace(/<\?xml[^>]*>\s*/, "")
      .replace(/<!--[\s\S]*?-->\s*/g, "")
      .replace(/width='\d+px' height='\d+px'/, `width='100%' height='100%' role='img' aria-label='${label}'`)
      .replace(/#000000/gi, "currentColor");
    mol.delete();
    await fs.writeFile(path.join(outPath, file.replace(/\.mdx$/, ".svg")), svg);
    count++;
  }
  console.log(`Wrote ${count} structures to ${path.relative(process.cwd(), outPath)}`);
}

main();
