import { load } from "https://deno.land/std@0.224.0/dotenv/mod.ts";
import { expect } from "https://deno.land/std@0.224.0/expect/mod.ts";
import { runNode } from "../../../utils/run-node.js";

const { ARTWORKS_USER, ARTWORKS_PASSWORD } = await load({
  envPath: ".env",
  export: true,
});

import { run } from "./script.js";

Deno.test(
  "ArtWorks Remove Background: remove background from image",
  async () => {
    const {
      costs: resultCosts,
      outputs: { image },
    } = await runNode(run, {
      env: {
        scope: {},
        variables: {
          ARTWORKS_USER,
          ARTWORKS_PASSWORD,
        },
      },
      inputs: {
        image:
          "https://cdn.jsdelivr.net/gh/my-piper/piper-nodes@main/assets/man_posing.jpg",
      },
    });
    console.log("Background removed image URL:", image);
    expect(typeof image).toBe("string");
    expect(image).toMatch(/^https/);
    expect(resultCosts).toBe(0.005);
  }
);
