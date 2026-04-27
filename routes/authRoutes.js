const express = require('express');
const router = express.Router();
const { login } = require('../controllers/authController');
const { validateLogin } = require('../utils/validation');

router.post('/login', validateLogin, login);

module.exports = router;
