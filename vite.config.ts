import { defineConfig } from "vite";
import problemMetadata from "./api/problem-metadata.js";

export default defineConfig({
  plugins: [{
    name: "problem-metadata",
    configureServer(server) {
      server.middlewares.use("/api/problem-metadata", problemMetadata);
    },
  }],
  // Keep built asset paths relative so the app also works on static hosts
  // that publish the site below a domain subpath.
  base: "/",
});

