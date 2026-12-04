// routes/meta.routes.js
const express = require('express');
const router = express.Router();
const metaController = require('../controllers/meta.controller');

router.get('/departments', metaController.departments);
router.get('/evidence-types', metaController.evidenceTypes);
router.get('/scale-levels', metaController.scaleLevels);

module.exports = router;
