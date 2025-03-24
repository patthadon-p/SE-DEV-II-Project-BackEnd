const express = require('express');
const {getRoles, getRole} = require('../controllers/roles');

const router = express.Router();

router.route('/')
    .get(getRoles);

router.route('/:id')
    .get(getRole);

module.exports = router;
