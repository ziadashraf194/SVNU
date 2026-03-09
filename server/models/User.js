const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

    role: { 
        type: String, 
        enum: ["admin", "student"], 
        default: "student"
    },

    name: { type: String, required: true },

    code: { type: Number, required: true },

    nationalID: { type: String, required: false },

    phone: { type: String },

    password: { type: String, select: false },

    isActive: { type: Boolean, default: true },

    image: { 
        type: String, 
        default: "https://cdn-icons-png.flaticon.com/512/149/149071.png"
    },

    groups: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Group"
    }]

}, { timestamps: true, versionKey: false });

module.exports = mongoose.model("User", userSchema);