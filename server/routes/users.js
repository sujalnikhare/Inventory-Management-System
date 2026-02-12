const express = require('express');
const User = require('../models/User');
const router = express.Router();

// Get all users (for admin panel)
router.get('/', async (req, res) => {
    try {
        const users = await User.find().select('-password').sort({ createdAt: -1 });
        
        res.json({
            success: true,
            data: users,
            count: users.length,
            message: 'Users fetched successfully'
        });
    } catch (error) {
        console.error('❌ Error fetching users:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch users',
            error: error.message
        });
    }
});

// Get single user by ID
router.get('/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        res.json({
            success: true,
            data: user,
            message: 'User fetched successfully'
        });
    } catch (error) {
        console.error('❌ Error fetching user:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch user',
            error: error.message
        });
    }
});

// Create new user (from admin panel)
// ❌ REMOVED BCRYPT HASHING - User model pre('save') hook handles it!
router.post('/', async (req, res) => {
    try {
        const { name, email, password, address, role = 'user' } = req.body;

        // Validation
        if (!name || !email || !password || !address) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required: name, email, password, address'
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User with this email already exists'
            });
        }

        // ✅ CREATE USER - Password will be hashed by pre('save') hook in User model
        const user = new User({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password: password, // ✅ Plain password - model will hash it
            address: address.trim(),
            role: role
        });

        const savedUser = await user.save();
        const userResponse = savedUser.toObject();
        delete userResponse.password;
        
        res.status(201).json({
            success: true,
            data: userResponse,
            message: 'User created successfully'
        });
    } catch (error) {
        console.error('❌ Error creating user:', error);
        
        // Handle validation errors
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to create user',
            error: error.message
        });
    }
});

// Update user
router.put('/:id', async (req, res) => {
    try {
        const { name, email, address, role, password } = req.body;

        const updateData = { name, email, address, role };
        
        // ✅ If password is provided, it will be hashed by pre('save') hook
        if (password) {
            updateData.password = password;
        }

        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        ).select('-password');

        if (!updatedUser) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }

        res.json({ 
            success: true, 
            data: updatedUser, 
            message: 'User updated successfully' 
        });
    } catch (error) {
        console.error('❌ Error updating user:', error);
        
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to update user',
            error: error.message
        });
    }
});

// Delete user
router.delete('/:id', async (req, res) => {
    try {
        const deletedUser = await User.findByIdAndDelete(req.params.id);
        
        if (!deletedUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            data: { id: deletedUser._id },
            message: 'User deleted successfully'
        });
    } catch (error) {
        console.error('❌ Error deleting user:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete user',
            error: error.message
        });
    }
});

// Search users by name or email
router.get('/search/:query', async (req, res) => {
    try {
        const query = req.params.query;
        const users = await User.find({
            $or: [
                { name: { $regex: query, $options: 'i' } },
                { email: { $regex: query, $options: 'i' } },
                { address: { $regex: query, $options: 'i' } }
            ]
        }).select('-password').sort({ createdAt: -1 });

        res.json({
            success: true,
            data: users,
            count: users.length,
            message: 'Search results fetched successfully'
        });
    } catch (error) {
        console.error('❌ Error searching users:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to search users',
            error: error.message
        });
    }
});

module.exports = router;