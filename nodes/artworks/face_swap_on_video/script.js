import { next } from "../../../utils/node.js";
import { ArtWorks } from "../utils.js";

function calculateCosts({ env }) {
  if (env.scope.ARTWORKS_USER === "user") {
    return 0;
  }
  return 0.01;
}

const CHECK_INTERVAL = 5_000;
const MAX_ATTEMPTS = 100;

export async function run({ env, inputs, state }) {
  const artworks = new ArtWorks(env, {
    checkInterval: CHECK_INTERVAL,
    maxAttempts: MAX_ATTEMPTS,
  });

  if (!state) {
    const { face, video } = inputs;

    return await artworks.createTask({
      type: "faceswap-on-video",
      payload: {
        base64: false,
        face,
        video,
      },
    });
  }

  const results = await artworks.checkTask(state);
  if ("__repeat" in results) {
    return results.__repeat;
  }

  const {
    video: { url: video },
  } = results;
  return next({
    outputs: { video },
    costs: calculateCosts({ env, inputs }),
  });
}
