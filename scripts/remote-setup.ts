// One-off: create the schema and load sample data in a free Turso database (TURSO_URL + TURSO_TOKEN in env).
import { openRemote } from "../lib/remote";
import { migrate } from "../lib/db";
import { seedAll } from "../lib/seed";
const d = openRemote();
migrate(d);
console.log(seedAll(d, { demo: true }));
