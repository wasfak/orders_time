import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const companySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    orderDay: { type: Number, required: true, min: 1, max: 31 },
    notes: { type: String, default: "" },
    // ISO key (yyyy-mm-dd) of the order date we last sent a "tomorrow" alert for.
    // Prevents duplicate notifications if the cron runs again.
    notifiedFor: { type: String, default: "" },
  },
  { timestamps: true },
);

export type CompanyType = InferSchemaType<typeof companySchema>;

export const Company: Model<CompanyType> =
  (models.Company as Model<CompanyType>) || model<CompanyType>("Company", companySchema);
