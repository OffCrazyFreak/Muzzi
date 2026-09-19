import { globalIgnores } from "eslint/config";
import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

// eslint-config-next 16 ships flat config directly. Going through FlatCompat
// instead throws "Converting circular structure to JSON" while it tries to
// serialise the plugin graph, which reads like a config error and is not one.
const config = [
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  ...coreWebVitals,
  ...typescript,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
];

export default config;
