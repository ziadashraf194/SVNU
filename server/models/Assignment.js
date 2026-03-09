const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  fileUrl: { type: String },
  codeTemplate: { type: String },

  group: { type: mongoose.Schema.Types.ObjectId, ref: "Group" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

  submissions: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    answerFileUrl: { type: String },
    answerCode: { type: String },
    answerText: { type: String },

    similarityScore: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ["pending", "correct", "wrong"],
      default: "pending"
    },

    teacherNote: { type: String },

    submittedAt: { type: Date, default: Date.now }
  }]

}, { timestamps: true, versionKey: false });

module.exports = mongoose.model("Assignment", assignmentSchema);