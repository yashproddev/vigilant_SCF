import fs from "fs";
import path from "path";
import { Framework, FrameworkId, RatingScale, BucketDef } from "./types";

const FRAMEWORK_DIR = path.resolve(process.cwd(), "framework");

function loadJSON<T>(p: string): T {
  return JSON.parse(fs.readFileSync(p, "utf-8")) as T;
}

export function loadRatingScale(): RatingScale {
  return loadJSON<RatingScale>(path.join(FRAMEWORK_DIR, "rating-scale.json"));
}

export function loadFramework(id: FrameworkId): Framework {
  const raw = loadJSON<Framework>(path.join(FRAMEWORK_DIR, `${id}.json`));
  // Onboarding frameworks "extend" recurrent: filter buckets, override weights.
  if (raw.extends && raw.includedBuckets) {
    const base = loadFramework(raw.extends);
    const buckets: BucketDef[] = raw.includedBuckets.map((inc) => {
      const baseBucket = base.buckets.find((b) => b.id === inc.id);
      if (!baseBucket) throw new Error(`Onboarding framework ${id} references missing bucket ${inc.id}`);
      const scale = inc.weight / baseBucket.weight;
      return {
        ...baseBucket,
        weight: inc.weight,
        subBuckets: baseBucket.subBuckets.map((sb) => ({ ...sb, weight: sb.weight * scale })),
      };
    });
    return { ...raw, buckets };
  }
  return raw;
}

export function frameworkForCounterparty(
  type: "supplier" | "customer",
  stage: "onboarding" | "recurrent",
): Framework {
  return loadFramework(`${type}-${stage}` as FrameworkId);
}
