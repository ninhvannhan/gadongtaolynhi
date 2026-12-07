import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [
      ".next/**",
      ".open-next/**",
      ".wrangler/**",
      "node_modules/**",
      "src/generated/**",
      "design/**",
      "coverage/**",
      "next-env.d.ts",
    ],
  },
  {
    // Business logic không được phụ thuộc React/Next (xem docs/technical-architecture.md §3)
    files: ["src/modules/**/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["react", "react-dom", "next", "next/*", "@/generated/*", "@prisma/*"] },
      ],
    },
  },
];

export default config;
