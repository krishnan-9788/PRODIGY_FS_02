const express = require('express');
const router = express.Router();
const {
    getEmployees,
    addEmployee,
    updateEmployee,
    deleteEmployee
} = require('../controllers/employeeController');
const { protect } = require('../middleware/authMiddleware');
const { validateEmployee } = require('../utils/validation');

router.route('/')
    .get(protect, getEmployees)
    .post(protect, validateEmployee, addEmployee);

router.route('/:id')
    .put(protect, validateEmployee, updateEmployee)
    .delete(protect, deleteEmployee);

module.exports = router;
