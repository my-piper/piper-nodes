import { load } from "https://deno.land/std@0.224.0/dotenv/mod.ts";
import { expect } from "https://deno.land/std@0.224.0/expect/mod.ts";
import { runNode } from "../../../utils/run-node.js";
import { run } from "./script.js";

const { ARTWORKS_USER, ARTWORKS_PASSWORD } = await load({
  envPath: ".env",
  export: true,
});

Deno.test(
  "ArtWorks Describe Image: describe image with high detail",
  async () => {
    const {
      costs: actualCosts,
      outputs: { text },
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
        details: "high",
      },
    });
    console.log("Image description (high detail):", text);
    expect(typeof text).toBe("string");
    expect(text.length).toBeGreaterThan(0);
    expect(actualCosts).toBe(0.0013);
  }
);
