import {
  Schema,
  model,
  models,
  type InferSchemaType,
  type Model,
} from "mongoose";

const pushSubSchema = new Schema(
  {
    endpoint: { type: String, required: true, unique: true },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
  },
  { timestamps: true },
);

export type PushSubType = InferSchemaType<typeof pushSubSchema>;

export const PushSub: Model<PushSubType> =
  (models.PushSub as Model<PushSubType>) ||
  model<PushSubType>("PushSub", pushSubSchema);
