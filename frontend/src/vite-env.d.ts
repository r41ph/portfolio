/// <reference types="vite/client" />
/// <reference types="vitest/globals"/>
/// <reference types="vite-plugin-svgr/client" />
declare module "vite-plugin-eslint";

interface ImportMetaEnv {
  readonly VITE_UNSPLASH_ACCESS_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
