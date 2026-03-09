const express = require('express');
router = express.Router()

ServerStatusRouter = require('./serverStatus');
AuthRuter = require('./auth');
Group = require('./group');
Assignment = require('./assignment');

router.use('/status', ServerStatusRouter);
router.use('/v1/auth', AuthRuter);
router.use('/v1/group', Group);
router.use('/v1/assignment', Assignment);
module.exports = router;


