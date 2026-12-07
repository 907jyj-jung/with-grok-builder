import { loadConfig } from "../config.js";
import { createApp } from "./app.js";

const mockFlag = process.argv.includes("--mock");
const config = loadConfig({ mock: mockFlag });
const app = createApp(config);

app.listen(config.port, config.host, () => {
  console.log(
    `Grok Bot Studio listening on http://${config.host}:${config.port} (mock=${config.mock})`,
  );
});
