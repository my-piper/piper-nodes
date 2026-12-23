import { load } from "https://deno.land/std@0.224.0/dotenv/mod.ts";
import { expect } from "https://deno.land/std@0.224.0/expect/mod.ts";
import { runNode } from "../../../utils/run-node.js";

const { ARTWORKS_USER, ARTWORKS_PASSWORD } = await load({
  envPath: ".env",
  export: true,
});

import { run } from "./script.js";

Deno.test(
  "ArtWorks Image to Image: generate image from image with prompt",
  async () => {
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
        denoisingStrength: 1,
        cfgScale: 7,
      },
    });
    console.log("Generated images:", images);
    expect(Array.isArray(images)).toBe(true);
    expect(images.length).toBe(2);
    expect(typeof images[0]).toBe("string");
    expect(images[0]).toMatch(/^https/);
    expect(resultCosts).toBe(0.01); // express performance * 2
  }
);

Deno.test(
  "ArtWorks Image to Image: generate with custom image size",
  async () => {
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
        denoisingStrength: 0.5,
        imageSize: "512:auto",
        cfgScale: 7,
      },
    });
    console.log("Generated images with custom size:", images);
    expect(Array.isArray(images)).toBe(true);
    expect(images.length).toBeGreaterThan(0);
    expect(typeof images[0]).toBe("string");
    expect(images[0]).toMatch(/^https/);
    // Cost depends on actual batch size returned by API
    expect(typeof resultCosts).toBe("number");
  }
);
