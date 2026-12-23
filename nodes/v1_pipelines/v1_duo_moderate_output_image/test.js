import { expect } from "https://deno.land/std@0.224.0/expect/mod.ts";
import { run } from "./script.js";

const inputs = {
  endpoint: "violations-detector-v5",
  image: "https://cdn.test/image.png",
  categories: ["weapons", "bogus"],
  providers: "siglip2|evil",
  consensus: " majority ",
};
const running = (outputs = {}) => ({
  moderation: { launch: "child", status: "running", outputs },
});

Deno.test("moderate_output_image starts the detector with sanitized inputs", async () => {
  const result = await run({ inputs });

  expect(result).toEqual({
    __type: "launch",
    launches: [{
      key: "moderation",
      deploy: { slug: "violations-detector-v5" },
      inputs: {
        image: inputs.image,
        providers: "siglip2",
        categories: "weapons",
        consensus: "majority",
      },
    }],
    delay: 3000,
  });
});

Deno.test("moderate_output_image falls back to defaults and requires a slug", async () => {
  const result = await run({
    inputs: { ...inputs, categories: [], providers: undefined, consensus: "x" },
  });

  expect(result.launches[0].inputs).toEqual({
    image: inputs.image,
    providers: "siglip2",
    categories: "underage",
    consensus: "off",
  });
  await expect(run({ inputs: { ...inputs, endpoint: "" } })).rejects.toThrow(
    "slug",
  );
});

Deno.test("moderate_output_image polls until labels arrive", async () => {
  const first = await run({ inputs, children: running() });
  const later = await run({ inputs, state: first.state, children: running() });

  expect(first).toEqual({
    __type: "repeat",
    delay: 3000,
    state: { attempt: 1 },
    progress: { total: 100, processed: 0 },
  });
  expect(later.state).toEqual({ attempt: 2 });
  await expect(run({ inputs, state: { attempt: 101 }, children: running() }))
    .rejects.toThrow("Max attempts exceeded");
});

Deno.test("moderate_output_image passes the image when no label blocks", async () => {
  const result = await run({
    inputs,
    children: running({ siglip2_labels: ["underage", "ethnic"] }),
  });

  expect(result).toEqual({ __type: "next", outputs: { image: inputs.image } });
});

Deno.test("moderate_output_image blocks a selected category", async () => {
  const blocked = run({
    inputs,
    children: running({ siglip2_labels: ["weapons_and_military"] }),
  });
  const all = run({
    inputs: { ...inputs, categories: "all" },
    children: running({ siglip2_labels: ["death_and_murder"] }),
  });

  await expect(blocked).rejects.toThrow(
    "Generated image is blocked: weapons_and_military",
  );
  await expect(all).rejects.toThrow("death_and_murder");
});
