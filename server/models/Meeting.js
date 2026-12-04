import mongoose from "mongoose";

const qaSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    answer: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const meetingSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    source: { type: String, required: true },
    sourceType: { type: String, enum: ["youtube", "upload"], default: "youtube" },
    language: { type: String, default: "auto" },
    provider: { type: String, required: true },
    collectionName: { type: String, required: true },
    title: { type: String, required: true },
    transcript: { type: String, required: true },
    summary: { type: String, default: "" },
    actionableItems: { type: String, default: "" },
    decisions: { type: String, default: "" },
    questions: { type: String, default: "" },
    qaHistory: { type: [qaSchema], default: [] },
  },
  { timestamps: true }
);

export const Meeting =
  mongoose.models.Meeting || mongoose.model("Meeting", meetingSchema);
