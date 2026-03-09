mongoose = require('mongoose');
const express = require('express');
router = express.Router()



router.get("/", (req, res) => {
    let dbStatus = "unknown";

    if (mongoose.connection.readyState === 0) {
        dbStatus = "disconnected";
    } else if (mongoose.connection.readyState === 1) {
        dbStatus = "connected";
    } else if (mongoose.connection.readyState === 2) {
        dbStatus = "connecting";
    } else if (mongoose.connection.readyState === 3) {
        dbStatus = "disconnecting";
    }

    res.status(200).json({
        status: "server running",
        message: "SVNU API server",
        database: dbStatus,
        time: new Date().toISOString()
    });
});


module.exports = router;