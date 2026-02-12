# Quick Reference Guide - Authentication System

## API Endpoints

### User Authentication
```
POST /api/auth/register
Body: { name, email, password, address, phone (optional) }
Response: { success, message, user, token }

POST /api/auth/login  
Body: { email, password }
Response: { success, message, user, token }
```

### Admin Authentication
```
POST /api/auth/admin/login
Body: { email, password }
Response: { success, message, user, token }

POST /api/auth/admin/register (Protected - requires admin token)
Body: { name, email, password, address, phone (optional), secretKey }
Response: { success, message, user }
```

### Profile
```
GET /api/auth/profile (Protected)
Response: { success, data: user }

GET /api/auth/check (Protected)
Response: { success, user, role }
```

## Authentication Flow

### 1. Registration
```
User fills form → Validation → POST /api/auth/register → User saved with hashed password → Token generated → Auto-login → Redirect to dashboard
```

### 2. Login
```
User enters credentials → POST /api/auth/login → Password verified → Token generated → Store in localStorage → Redirect to dashboard
```

### 3. Protected Routes
```
Request → Authorization header with token → Middleware verifies token → Extract user → Pass to route → Response
```

## Frontend Setup

### AuthContext Usage
```javascript
const { 
  user,           // Current user object
  userType,       // 'user' or 'admin'
  loading,        // Loading state
  error,          // Error message
  login,          // Login function
  loginAdmin,     // Admin login function
  registerUser,   // User registration function
  registerAdmin,  // Admin registration function
  logout,         // Logout function
  isAuthenticated, // Boolean: user logged in?
  isAdmin        // Boolean: user is admin?
} = useAuth();
```

### Protected Component Example
```javascript
import PrivateRoute from './components/Shared/PrivateRoute';

<Route 
  path="/user/dashboard" 
  element={
    <PrivateRoute role="user">
      <UserDashboard />
    </PrivateRoute>
  } 
/>

<Route 
  path="/admin/dashboard" 
  element={
    <PrivateRoute role="admin">
      <AdminDashboard />
    </PrivateRoute>
  } 
/>
```

## Password Hashing Details

### How It Works:
1. User submits plain password
2. Express route receives plain password
3. NOT hashed in route (removed duplicate hashing)
4. User model's `pre('save')` hook automatically hashes it
5. `bcryptjs` with 10 salt rounds
6. Hashed password stored in MongoDB

### Login Verification:
```javascript
const isPasswordValid = await bcrypt.compare(password, user.password);
// Compares plain password with hashed password from DB
```

## Error Handling

### Status Codes Used:
- `201`: Created (successful registration)
- `200`: OK (successful login, fetch)
- `400`: Bad Request (validation errors)
- `401`: Unauthorized (no token or invalid token)
- `403`: Forbidden (insufficient permissions)
- `409`: Conflict (duplicate email)
- `500`: Server Error (database or system error)

### Common Error Messages:
```
"All fields are required" - Missing required fields
"User already exists with this email" - Duplicate email
"Invalid email or password" - Wrong credentials
"Only admins can create admin accounts" - Permission denied
"Invalid admin secret key" - Wrong secret key
"Authentication required" - No token or expired token
```

## Database Queries

### Create User
```javascript
const user = new User({
  name, email, password, address, phone, role
});
await user.save(); // Password hashed here
```

### Find User
```javascript
const user = await User.findOne({ email });
const user = await User.findById(id);
```

### Compare Password
```javascript
const isMatch = await user.comparePassword(candidatePassword);
```

### Update User
```javascript
await User.findByIdAndUpdate(id, { name, email, address }, { new: true });
```

## JWT Token Structure

### Payload
```javascript
{
  userId: "user_id_from_mongodb",
  role: "user" or "admin",
  iat: issued_at_timestamp,
  exp: expiration_timestamp (24 hours)
}
```

### Usage
```javascript
// Generate
const token = jwt.sign(
  { userId: user._id, role: user.role },
  process.env.JWT_SECRET || 'your-secret-key',
  { expiresIn: '24h' }
);

// Verify (in middleware)
const decoded = jwt.verify(token, process.env.JWT_SECRET);
// decoded contains { userId, role, iat, exp }
```

## Environment Variables

Create `.env` file in server directory:
```
MONGODB_URI=mongodb://localhost:27017/inventoryms
JWT_SECRET=your-secret-key-here
NODE_ENV=development
```

## Debugging Tips

### Backend (Node.js)
```javascript
// Check request details
console.log('Request body:', req.body);
console.log('Token:', req.header('Authorization'));
console.log('User from middleware:', req.user);

// Check database
// MongoDB Compass: localhost:27017 > inventoryms > users
```

### Frontend (React)
```javascript
// Check stored auth data
console.log('Token:', localStorage.getItem('token'));
console.log('User:', localStorage.getItem('user'));
console.log('User Type:', localStorage.getItem('userType'));

// Check network requests
// Browser DevTools > Network tab > look for auth requests
```

## Common Issues & Solutions

| Issue | Check | Solution |
|-------|-------|----------|
| "Cannot connect to server" | Is backend running on port 5000? | `npm start` in /server |
| "Server error" in registration | Check browser console | Look for specific error in console |
| User not logging in | Check localStorage | Make sure token is being stored |
| Admin can't register another admin | Are you logged in as admin? | Login to admin account first |
| Token expired | Check localStorage expiry | User needs to login again |
| Password not matching | Using bcrypt.compare? | Don't compare plain passwords |

## File Locations

```
server/
├── middleware/auth.js          # Token verification
├── models/User.js              # User schema & password hashing
└── routes/auth.js              # All auth endpoints

client/
├── src/context/AuthContext.js  # Authentication state management
├── src/services/api.js         # API calls & interceptors
└── src/components/Auth/
    ├── UserLogin.js
    ├── UserRegister.js
    ├── AdminLogin.js
    └── AdminRegister.js
```

## Testing Checklist

- [ ] User can register with valid data
- [ ] User cannot register with duplicate email
- [ ] User cannot register with invalid email format
- [ ] User cannot register with password < 6 characters
- [ ] User is auto-logged in after registration
- [ ] User can login with correct credentials
- [ ] User cannot login with wrong password
- [ ] Admin can login with correct credentials
- [ ] Admin can register new admin (with secret key)
- [ ] Regular user cannot access admin routes
- [ ] Protected routes require authentication
- [ ] Logout clears all auth data
- [ ] Token refresh on page reload works
