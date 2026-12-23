import { load } from "https://deno.land/std@0.224.0/dotenv/mod.ts";
import { expect } from "https://deno.land/std@0.224.0/expect/mod.ts";
import { runNode } from "../../../utils/run-node.js";

const { ARTWORKS_USER, ARTWORKS_PASSWORD } = await load({
  envPath: ".env",
  export: true,
});

import { run } from "./script.js";

Deno.test("ArtWorks Upscale Image: run function exists and is async", () => {
  expect(typeof run).toBe("function");
  expect(run.constructor.name).toBe("AsyncFunction");
});

Deno.test("ArtWorks Upscale Image: upscale image with 2x resize", async () => {
  const {
    costs,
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
      upscalingResize: 4,
    },
  });
  console.log("Upscaled image URL:", image);
  expect(typeof image).toBe("string");
  expect(image).toMatch(/^https/);
  expect(costs).toBe(0.02); // 0.005 * 4
});
