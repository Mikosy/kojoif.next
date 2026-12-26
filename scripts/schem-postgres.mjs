import fs from "node:fs";
import path from "node:path";

const schemaPath = path.join(process.cwd(), "prisma", "schema.prisma");

if (!fs.existsSync(schemaPath)) {
  console.error("schema.prisma not found at", schemaPath);
  process.exit(1);
}

let schema = fs.readFileSync(schemaPath, "utf8");

// Switch provider from mysql -> postgresql
schema = schema.replace(
  /provider\s*=\s*"mysql"/,
  'provider = "postgresql"'
);

// Replace MySQL-only column attributes if present
schema = schema
  .replace(/@db\.LongText/g, "@db.Text")
  .replace(/@db\.TinyInt/g, "@db.SmallInt");

fs.writeFileSync(schemaPath, schema, "utf8");
console.log("✔ Converted prisma/schema.prisma provider to postgresql");