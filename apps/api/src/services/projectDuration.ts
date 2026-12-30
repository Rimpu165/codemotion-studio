import type { Types } from "mongoose";
import { ProjectModel } from "../models/Project";
import { SceneModel } from "../models/Scene";

export async function recalculateProjectDuration(projectId: Types.ObjectId): Promise<number> {
  const result = await SceneModel.aggregate<{ total: number }>([
    { $match: { projectId } },
    { $group: { _id: null, total: { $sum: "$durationMs" } } },
  ]);

  const totalDurationMs = result[0]?.total ?? 0;
  await ProjectModel.updateOne({ _id: projectId }, { $set: { durationMs: totalDurationMs } });
  return totalDurationMs;
}

export async function normalizeSceneOrder(projectId: Types.ObjectId): Promise<void> {
  const scenes = await SceneModel.find({ projectId })
    .sort({ order: 1, createdAt: 1 })
    .select("_id")
    .lean();
  if (scenes.length === 0) return;

  await SceneModel.bulkWrite(
    scenes.map((scene, idx) => ({
      updateOne: {
        filter: { _id: scene._id },
        update: { $set: { order: idx } },
      },
    })),
  );
}
