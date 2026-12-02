import app from "./app.js";
import { initDB } from "./config/db.js";
import config from "./config/index.js";

const main = async () => {
  initDB();
  app.listen(config.port, () => {
    console.log(`App is running on port ${config.port}`);
  });
};
main();
