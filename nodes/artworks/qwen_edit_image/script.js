import { next } from "../../../utils/node.js";
import { ArtWorks } from "../utils.js";

const IMAGE_COST = 0.01;

function calculateCosts({ env, images }) {
  if (env.scope.ARTWORKS_USER === "user") {
    return 0;
  }

  return images.length * IMAGE_COST;
}

const CHECK_INTERVAL = 3_000;
const MAX_ATTEMPTS = 100;

export async function run({ env, inputs, state }) {
  const artworks = new ArtWorks(env, {
    checkInterval: CHECK_INTERVAL,
    maxAttempts: MAX_ATTEMPTS,
  });

  if (!state) {
    const {
      prompt,
      checkpoint,
      image1,
      image2,
      image3,
      megapixels,
      smartCrop,
      seed,
    } = inputs;

    // Order matters: the prompt refers to them as Image 1, 2, 3
    const images = [image1, image2, image3].filter(Boolean);

    return await artworks.createTask({
      type: "image-to-image",
      payload: {
        base64: false,
        prompt,
        baseModel: "Qwen-Image-Edit 2511",
        checkpoint,
        images,
        megapixels,
        smartCrop,
        ...(seed > 0 ? { seed } : {}),
      },
    });
  }

  const results = await artworks.checkTask(state);
  if ("__repeat" in results) {
    return results.__repeat;
  }

  const images = results.images.map((i) => i.url);
  const [image1] = images;
  return next({
    outputs: { images, image1 },
    costs: calculateCosts({ env, images }),
  });
}
