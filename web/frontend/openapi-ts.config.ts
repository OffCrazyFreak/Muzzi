import { defineConfig } from "@hey-api/openapi-ts";

/** Pydantic is the source of truth; this is how it reaches TypeScript.
 *
 * The backend publishes its own models as OpenAPI, so a renamed field shows up
 * here as a type error and at runtime as a failed parse, rather than as an
 * undefined three weeks later. Generated output is never hand-edited: the
 * services, query keys and hooks that use it are, and they live beside it.
 *
 * Run `pnpm generate:api` with the backend up.
 */
export default defineConfig({
  input: process.env.MUZZI_API_URL
    ? `${process.env.MUZZI_API_URL}/openapi.json`
    : "http://127.0.0.1:8765/openapi.json",
  output: {
    path: "src/lib/api/generated",
    postProcess: ["prettier", "eslint"],
  },
  plugins: [
    "@hey-api/typescript",
    // Runtime validation, generated from the same spec as the types. Types
    // alone only check what this code believes; the parse checks what the
    // backend actually sent.
    { name: "zod", exportFromIndex: true },
  ],
});
