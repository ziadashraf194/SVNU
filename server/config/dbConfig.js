const mongoose = require('mongoose');

mongoose.connect(process.env.MONGOOSE_URI)
    .then(() => {
        console.log("mongo connected successfully");
    })
    .catch((err) => {
        console.error('Error:', err);
    });

    module.exports = mongoose;