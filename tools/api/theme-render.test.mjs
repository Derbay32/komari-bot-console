import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

import { loadTypeScriptModule, toDataUrl } from "./typescript-modules.mjs";

const passthrough = toDataUrl(`
  export const App = ({ children }) => children;
  export const AntdRegistry = App;
  export const QueryClientProvider = App;
  export const ReactQueryDevtools = () => null;
  export const getQueryClient = () => ({});
  export default {};
`);
const themeContext = toDataUrl(`
  export let resolvedTheme;
  export const setResolvedTheme = value => { resolvedTheme = value; };
  export const useTheme = () => ({ resolvedTheme });
  export const ThemeProvider = ({ children }) => children;
`);
const antd = toDataUrl(`
  export const App = ({ children }) => children;
  export const theme = { defaultAlgorithm: 'light', darkAlgorithm: 'dark' };
  export let config;
  export function ConfigProvider({ children, theme }) {
    config = theme;
    return children;
  }
`);
const imports = {
  react: import.meta.resolve("react"),
  "react/jsx-runtime": import.meta.resolve("react/jsx-runtime"),
  antd,
  "antd/locale/zh_CN": passthrough,
  "@tanstack/react-query": passthrough,
  "@tanstack/react-query-devtools": passthrough,
  "next-themes": themeContext,
  "@/lib/query-client": passthrough,
};
const providerUrl = loadTypeScriptModule("src/app/providers.tsx", imports);
const { Providers } = await import(providerUrl);
// Model the post-hydration snapshot while retaining React's real memo dispatcher.
const clientReadyReact = toDataUrl(`
  export { useMemo } from ${JSON.stringify(imports.react)};
  export const useSyncExternalStore = (_subscribe, getSnapshot) => getSnapshot();
`);
const { Providers: ClientReadyProviders } = await import(
  loadTypeScriptModule("src/app/providers.tsx", { ...imports, react: clientReadyReact })
);
const context = await import(themeContext);
const captured = await import(antd);
const { metadata } = await import(
  loadTypeScriptModule("src/app/layout.tsx", {
    "react/jsx-runtime": imports["react/jsx-runtime"],
    "@ant-design/nextjs-registry": passthrough,
    "antd/dist/reset.css": passthrough,
    "./globals.css": passthrough,
    "./providers": providerUrl,
  })
);

describe("theme hydration contract", () => {
  // The real server dispatcher uses getServerSnapshot, as initial hydration does.
  for (const resolvedTheme of [undefined, "light", "dark"]) {
    it(`keeps initial Ant Design tokens stable with theme ${resolvedTheme}`, () => {
      context.setResolvedTheme(resolvedTheme);
      assert.equal(renderToString(createElement(Providers, null, "content")), "content");
      assert.equal(captured.config.algorithm, "light");
      assert.equal(captured.config.cssVar?.key, "console-light");
      assert.equal(captured.config.token.colorBgLayout, "#F8ECEA");
      assert.equal(captured.config.components.Table.headerBg, "#F9EFEA");
    });
  }

  for (const resolvedTheme of ["light", "dark"]) {
    it(`uses a separate variable scope for the client-ready ${resolvedTheme} theme`, () => {
      context.setResolvedTheme(resolvedTheme);
      renderToString(createElement(ClientReadyProviders, null, "content"));
      assert.equal(captured.config.algorithm, resolvedTheme);
      assert.equal(captured.config.cssVar?.key, `console-${resolvedTheme}`);
    });
  }

  it("declares the Dark Reader opt-out in static root metadata", () => {
    // Next.js omits empty metadata values, so the lock needs non-empty content.
    assert.equal(metadata.other?.["darkreader-lock"], "true");
  });
});
