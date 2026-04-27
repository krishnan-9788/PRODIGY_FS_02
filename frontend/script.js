const API_URL = window.location.port === '5000' ? '/api' : 'http://localhost:5000/api';

// State Management
let allEmployees = [];

// Utility: Show Alert
function showAlert(message, type = 'success') {
    const alertEl = document.getElementById('alert');
    if (alertEl) {
        alertEl.textContent = message;
        alertEl.style.display = 'block';
        alertEl.style.background = type === 'success' ? '#10b981' : '#ef4444';
        setTimeout(() => { alertEl.style.display = 'none'; }, 3000);
    }
}

// Validation Logic
function validateForm(formData) {
    let isValid = true;
    const errors = {
        name: '',
        email: '',
        role: '',
        salary: ''
    };

    if (!formData.name || formData.name.trim() === '') {
        errors.name = 'Name is required';
        isValid = false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email || !emailRegex.test(formData.email)) {
        errors.email = 'Valid email is required';
        isValid = false;
    }

    if (!formData.role || formData.role.trim() === '') {
        errors.role = 'Role is required';
        isValid = false;
    }

    if (!formData.salary || isNaN(formData.salary) || formData.salary <= 0) {
        errors.salary = 'Salary must be a positive number';
        isValid = false;
    }

    // Display errors
    Object.keys(errors).forEach(key => {
        const errorEl = document.getElementById(`${key}Error`);
        if (errorEl) errorEl.textContent = errors[key];
    });

    return isValid;
}

// Authentication Logic
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = e.target.username.value;
        const password = e.target.password.value;

        try {
            const res = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json();

            if (data.success) {
                localStorage.setItem('token', data.token);
                window.location.href = 'dashboard.html';
            } else {
                showAlert(data.message || 'Login failed', 'error');
            }
        } catch (err) {
            showAlert('Server error', 'error');
        }
    });
}

// Dashboard Logic
if (window.location.pathname.includes('dashboard.html')) {
    const token = localStorage.getItem('token');
    
    // Protect Dashboard
    if (!token) {
        window.location.href = 'index.html';
    }

    const employeeList = document.getElementById('employeeList');
    const employeeForm = document.getElementById('employeeForm');
    const modal = document.getElementById('employeeModal');
    const addBtn = document.getElementById('addBtn');
    const closeBtn = document.querySelector('.close');
    const searchInput = document.getElementById('searchInput');
    const totalCountEl = document.getElementById('totalCount');
    let editingId = null;

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('token');
        window.location.href = 'index.html';
    });

    // Modal Logic
    const openModal = (title = 'Add Employee') => {
        editingId = null;
        document.getElementById('formTitle').textContent = title;
        document.getElementById('submitBtn').textContent = 'Save Employee';
        employeeForm.reset();
        // Clear errors
        document.querySelectorAll('.error-msg').forEach(el => el.textContent = '');
        modal.style.display = 'flex';
    };

    const closeModal = () => {
        modal.style.display = 'none';
        employeeForm.reset();
        editingId = null;
    };

    addBtn.addEventListener('click', () => openModal());
    closeBtn.addEventListener('click', closeModal);
    window.onclick = (event) => { if (event.target == modal) closeModal(); };

    // Fetch Employees
    const fetchEmployees = async () => {
        try {
            const res = await fetch(`${API_URL}/employees`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                allEmployees = data.data;
                renderEmployees(allEmployees);
                updateStats(allEmployees.length);
            } else if (res.status === 401) {
                localStorage.removeItem('token');
                window.location.href = 'index.html';
            }
        } catch (err) {
            showAlert('Failed to fetch employees', 'error');
        }
    };

    const updateStats = (count) => {
        if (totalCountEl) totalCountEl.textContent = `Total: ${count}`;
    };

    // Render Table
    const renderEmployees = (employees) => {
        employeeList.innerHTML = employees.map(emp => `
            <tr class="animate">
                <td>${emp.name}</td>
                <td>${emp.email}</td>
                <td>${emp.role}</td>
                <td>$${Number(emp.salary).toLocaleString()}</td>
                <td class="actions">
                    <button class="btn btn-sm btn-edit" onclick="editEmployee('${emp._id}')">Edit</button>
                    <button class="btn btn-sm btn-delete" onclick="deleteEmployee('${emp._id}')">Delete</button>
                </td>
            </tr>
        `).join('');
    };

    // Search Feature
    searchInput.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = allEmployees.filter(emp => 
            emp.name.toLowerCase().includes(term) || 
            emp.role.toLowerCase().includes(term) ||
            emp.email.toLowerCase().includes(term)
        );
        renderEmployees(filtered);
    });

    // Add/Update Employee
    employeeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = {
            name: e.target.name.value,
            email: e.target.email.value,
            role: e.target.role.value,
            salary: e.target.salary.value
        };

        if (!validateForm(formData)) return;

        try {
            const method = editingId ? 'PUT' : 'POST';
            const url = editingId ? `${API_URL}/employees/${editingId}` : `${API_URL}/employees`;
            
            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });
            const data = await res.json();

            if (data.success) {
                showAlert(editingId ? 'Employee updated' : 'Employee added');
                closeModal();
                fetchEmployees();
            } else {
                showAlert(data.message || 'Operation failed', 'error');
            }
        } catch (err) {
            showAlert('Server error', 'error');
        }
    });

    // Edit Employee Handler
    window.editEmployee = (id) => {
        const emp = allEmployees.find(e => e._id === id);
        if (!emp) return;

        editingId = id;
        document.getElementById('formTitle').textContent = 'Edit Employee';
        document.getElementById('submitBtn').textContent = 'Update Employee';
        
        employeeForm.name.value = emp.name;
        employeeForm.email.value = emp.email;
        employeeForm.role.value = emp.role;
        employeeForm.salary.value = emp.salary;
        
        // Clear errors
        document.querySelectorAll('.error-msg').forEach(el => el.textContent = '');
        modal.style.display = 'flex';
    };

    // Delete Employee Handler
    window.deleteEmployee = async (id) => {
        if (!confirm('Are you sure you want to delete this employee? This action cannot be undone.')) return;

        try {
            const res = await fetch(`${API_URL}/employees/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                showAlert('Employee deleted');
                fetchEmployees();
            }
        } catch (err) {
            showAlert('Delete failed', 'error');
        }
    };

    fetchEmployees();
}
