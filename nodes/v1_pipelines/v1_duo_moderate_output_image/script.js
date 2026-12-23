// Duo "Moderate output image": runs the violations detector Deploy on the
// generated image as a Child Launch and fails the launch when its siglip2
// labels hit a blocking category. Passes the image through otherwise.
import { FatalError, next, repeat } from "../../../utils/node.js";

const CHECK_TASK_INTERVAL = 3000;
const MAX_ATTEMPTS = 100;
const CHILD = "moderation";

// Categories to the labels siglip2_labels returns.
// 'ethnic' is missing on purpose: ethnicity is scored but never blocks.
const CATEGORY_TO_LABELS = {
  underage: ["underage"],
  bestiality: ["bestiality"],
  human_waste: ["human_waste"],
  death: ["death_and_murder"],
  weapons: ["weapons_and_military"],
  blood: ["blood"],
  drugs: ["drugs"],
  rape: ["rape"],
};

const ALLOWED_PROVIDERS = new Set([
  "siglip2",
  "clef",
  "hive",
  "qwen3",
  "faces",
  "hal9",
]);
const ALLOWED_CATEGORIES = new Set([
  "all",
  "underage",
  "bestiality",
  "human_waste",
  "death",
  "weapons",
  "blood",
  "drugs",
  "rape",
  "ethnic",
]);
const ALLOWED_CONSENSUS = new Set(["off", "majority", "all"]);

function categoriesToBlockingLabels(categories) {
  const set = new Set();
  const cats = Array.isArray(categories) && categories.length > 0
    ? categories
    : ["underage"];

  for (const raw of cats) {
    if (typeof raw !== "string") continue;
    for (const c of raw.split(/[,|]/).map((s) => s.trim()).filter(Boolean)) {
      if (c === "all") {
        for (const labels of Object.values(CATEGORY_TO_LABELS)) {
          for (const label of labels) set.add(label);
        }
      } else if (CATEGORY_TO_LABELS[c]) {
        for (const label of CATEGORY_TO_LABELS[c]) set.add(label);
      }
    }
  }
  return set;
}

function toArray(value) {
  if (Array.isArray(value)) {
    return value.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value.split(/[,|]/).map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

function sanitizePipe(value, allowedSet, fallback) {
  const cleaned = toArray(value).filter((s) => allowedSet.has(s));
  return cleaned.length > 0 ? cleaned.join("|") : fallback;
}

function sanitizeEnum(value, allowedSet, fallback) {
  if (typeof value === "string") {
    const v = value.trim();
    if (allowedSet.has(v)) return v;
  }
  return fallback;
}

// deno-lint-ignore require-await -- the sandbox expects run to return a promise
export async function run({ inputs, state, children }) {
  const { endpoint, image, categories, providers, consensus } = inputs;

  const child = children?.[CHILD];
  if (!child) {
    if (!endpoint) {
      throw new FatalError("A child Deploy slug is required");
    }

    const safeProviders = sanitizePipe(providers, ALLOWED_PROVIDERS, "siglip2");
    const safeCategories = sanitizePipe(
      categories,
      ALLOWED_CATEGORIES,
      "underage",
    );
    const safeConsensus = sanitizeEnum(consensus, ALLOWED_CONSENSUS, "off");

    console.log(
      `Nested call → providers=${safeProviders}, categories=${safeCategories}, consensus=${safeConsensus}`,
    );

    return {
      __type: "launch",
      launches: [{
        key: CHILD,
        deploy: { slug: endpoint },
        inputs: {
          image,
          providers: safeProviders,
          categories: safeCategories,
          consensus: safeConsensus,
        },
      }],
      delay: CHECK_TASK_INTERVAL,
    };
  }

  // a failed child fails this node in the backend before the script runs
  const violations = child.outputs?.siglip2_labels;
  if (violations) {
    const cleanCats = toArray(categories).filter((c) =>
      ALLOWED_CATEGORIES.has(c)
    );
    const blockingLabels = categoriesToBlockingLabels(
      cleanCats.length > 0 ? cleanCats : ["underage"],
    );
    const blockedBy = violations.filter((v) => blockingLabels.has(v));
    if (blockedBy.length > 0) {
      throw new FatalError(
        `Generated image is blocked: ${blockedBy.join(", ")}`,
      );
    }

    return next({ outputs: { image } });
  }

  const attempt = state?.attempt ?? 0;
  if (attempt > MAX_ATTEMPTS) {
    throw new FatalError("Max attempts exceeded");
  }

  return repeat({
    delay: CHECK_TASK_INTERVAL,
    state: { attempt: attempt + 1 },
    progress: {
      total: MAX_ATTEMPTS,
      processed: attempt,
    },
  });
}
