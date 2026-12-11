import roadmapJson from "./roadmap.json";
import { RoadmapSeedSchema, type RoadmapSeed } from "./schema";

export const SEED_ROADMAPS: RoadmapSeed = RoadmapSeedSchema.parse(roadmapJson);
