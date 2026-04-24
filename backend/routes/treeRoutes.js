const express = require('express');
const router = express.Router();
const treeController = require('../controllers/treeController');

router.post('/bfhl', treeController.processTree);

module.exports = router;
