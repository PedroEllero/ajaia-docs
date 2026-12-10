import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const src = path.join(root, "prisma", "dev.db");
const dest = path.join(root, "prisma", "seed.db");

if (!fs.existsSync(src)) {
  console.error("Missing prisma/dev.db — run npm run db:seed first.");
  process.exit(1);
}

fs.copyFileSync(src, dest);
console.log("Copied prisma/dev.db → prisma/seed.db for Vercel demo deploy.");