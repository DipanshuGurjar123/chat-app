const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
       name: {
        type: String,
        required: true,
        trim: true
       },

       email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
       },

       password: {
        type: String,
        required: true,
       },

       profileImage: {
        type: String,
        default: ""
       },

       lastSeen: {
            type: Date,
            default: null
        }
    },{
        timestamps: true
    }
)

const userModel = mongoose.model("User", userSchema);

module.exports = userModel;