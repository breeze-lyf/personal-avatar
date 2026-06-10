import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createServer as createViteServer } from "vite";
import { createApp } from "./app";
import { loadMiniMaxConfig } from "./config";
import { parseDbml } from "./dbml";
import { analyzeWithMiniMax } from "./minimax";

const root = process.cwd();
const model = parseDbml(
  await readFile(resolve(root, "data/xiwu-er-model.dbml"), "utf8")
);
const config = loadMiniMaxConfig();
const port = Number(process.env.PORT ?? 8787);
const isProduction = process.env.NODE_ENV === "production";

const vite = isProduction
  ? null
  : await createViteServer({
      root,
      server: { middlewareMode: true },
      appType: "spa"
    });

const app = createApp({
  model,
  memoryDirectory: resolve(root, "memory"),
  analyzer: (message) =>
    analyzeWithMiniMax({
      message,
      model,
      config
    }),
  frontendMiddleware: vite?.middlewares,
  productionAssets: isProduction ? resolve(root, "dist") : undefined
});

app.listen(port, () => {
  console.log(`罗宇锋数字分身已启动：http://localhost:${port}`);
});
