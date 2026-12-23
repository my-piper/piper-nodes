import { load } from "https://deno.land/std@0.224.0/dotenv/mod.ts";
import { expect } from "https://deno.land/std@0.224.0/expect/mod.ts";
import { runNode } from "../../../utils/run-node.js";

const { ARTWORKS_USER, ARTWORKS_PASSWORD } = await load({
  envPath: ".env",
  export: true,
});

import { run } from "./script.js";

const IMAGE =
  "https://cdn.jsdelivr.net/gh/my-piper/piper-nodes@main/assets/man_posing.jpg";

Deno.test("ArtWorks QWEN Edit image: edits one image by prompt", async () => {
  const env = {
    scope: {},
    variables: { ARTWORKS_USER, ARTWORKS_PASSWORD },
  };

  const {
    costs,
    outputs: { images, image1 },
  } = await runNode(run, {
    env,
    inputs: {
      checkpoint: "qwenImageEdit2511_fp8.safetensors",
      image1: IMAGE,
      prompt: "The man from Image 1 stands on a beach at noon",
      megapixels: 1,
    },
  });

  expect(images.length).toBeGreaterThan(0);
  expect(image1).toBe(images[0]);
  expect(image1).toMatch(/^https/);
  expect(costs).toBe(images.length * 0.01);
});
