import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { generateApi } from "swagger-typescript-api";

const url = process.env.CEPHEID_SWAGGER_URL;
const spec = url
  ? await (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Swagger HTTP " + response.status);
      return response.json();
    })()
  : JSON.parse(await readFile("../cepheids-backend/docs/swagger.json", "utf8"));

const operations = [
  ["/cepheids", "get", "listCepheids"],
  ["/cepheids", "post", "createCepheidDraft"],
  ["/cepheids/draft", "get", "getCepheidDraft"],
  ["/cepheids/feed", "get", "getCepheidFeed"],
  ["/cepheids/feed/{id}", "get", "getCepheidFeedById"],
  ["/cepheids/{id}", "delete", "deleteCepheid"],
  ["/cepheids/{id}/publish", "put", "publishCepheid"],
  ["/cepheids/{id}/like", "post", "likeCepheid"],
];
for (const [path, method, operationId] of operations) {
  spec.paths[path][method].operationId = operationId;
}

await generateApi({
  fileName: "CepheidApi.ts",
  output: resolve("src/api"),
  spec,
  httpClientType: "axios",
});
