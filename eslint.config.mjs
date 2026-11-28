import next from "eslint-config-next";

// eslint-config-next@16 ships a flat config directly, so the legacy
// FlatCompat bridge (@eslint/eslintrc) is no longer needed or compatible.
const eslintConfig = [
  ...next,
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
    ],
  },
];

export default eslintConfig;
