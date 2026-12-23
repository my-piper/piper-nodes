import { expect } from "https://deno.land/std@0.224.0/expect/mod.ts";
import { runNode } from "../../../utils/run-node.js";
import { run } from "./script.js";

const ARTWORKS_USER = Deno.env.get("ARTWORKS_USER");
const ARTWORKS_PASSWORD = Deno.env.get("ARTWORKS_PASSWORD");

Deno.test({
  name: "ArtWorks Outpaint on Image: outpaint image with custom distances",
  fn: async () => {
    const {
      costs: resultCosts,
      outputs: { images },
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
        prompt: "a beautiful man posing in nature, high detail, photorealistic",
        checkpoint: "juggernautXL_v9Rundiffusionphoto2.safetensors",
        performance: "express",
        batchSize: 2,
        denoisingStrength: 0.5,
        cfgScale: 7,
      },
    });
    console.log("Outpainted images:", images);
    expect(Array.isArray(images)).toBe(true);
    expect(images.length).toBe(2);
    expect(typeof images[0]).toBe("string");
    expect(images[0]).toMatch(/^https/);
    expect(resultCosts).toBe(0.01); // express performance * 2
  },
});
