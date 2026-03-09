const mongoose = require("mongoose");

const groupSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true
    },

    description: String,

    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    students: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],



}, { timestamps: true, versionKey: false });

module.exports = mongoose.model("Group", groupSchema);