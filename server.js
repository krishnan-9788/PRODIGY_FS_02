const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const { registerAdmin } = require('./controllers/authController');
const Admin = require('./models/Admin');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Body parser
app.use(express.json());

// Enable CORS
app.use(cors());

// Static folder
app.use(express.static(path.join(__dirname, 'frontend')));

// Route to serve login page as default
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// Mount routers
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, async () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
    
    // Seed admin if not exists
    try {
        const adminCount = await Admin.countDocuments();
        if (adminCount === 0) {
            await registerAdmin('admin', 'admin123');
            console.log('Default admin created: admin / admin123');
        }
    } catch (err) {
        console.error('Error seeding admin:', err.message);
    }
});
