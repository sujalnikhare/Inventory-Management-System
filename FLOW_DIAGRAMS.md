# System Architecture & Flow Diagrams

## 1. Complete Authentication Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React)                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────────┐        ┌──────────────────────┐      │
│  │   Auth Components    │        │   AuthContext Hook   │      │
│  ├──────────────────────┤        ├──────────────────────┤      │
│  │ UserLogin.js         │◄──────►│ useAuth()            │      │
│  │ UserRegister.js      │        │ ├─ user             │      │
│  │ AdminLogin.js        │        │ ├─ userType         │      │
│  │ AdminRegister.js     │        │ ├─ login()          │      │
│  │ PrivateRoute.js      │        │ ├─ registerUser()   │      │
│  └──────────────────────┘        │ ├─ registerAdmin()  │      │
│           │                       │ └─ logout()         │      │
│           │                       └──────────────────────┘      │
│           │                                │                   │
│           └────────────────┬────────────────┘                   │
│                           │                                     │
│                    ┌──────▼──────┐                              │
│                    │   api.js     │                              │
│                    │  (axios)     │                              │
│                    └──────┬──────┘                              │
│                           │                                     │
└─────────────────────────┼──────────────────────────────────────┘
                          │
                          │ HTTP Requests
                          │
┌─────────────────────────▼──────────────────────────────────────┐
│                     BACKEND (Express)                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  PORT: 5000                                                     │
│                                                                 │
│  ┌────────────────────────────────────────────────────────┐    │
│  │              Route Handlers                            │    │
│  ├────────────────────────────────────────────────────────┤    │
│  │                                                        │    │
│  │  POST /api/auth/register        (Public)             │    │
│  │    ├─ Validate input                                │    │
│  │    ├─ Check duplicate email                         │    │
│  │    └─ Create user (password hashed by pre hook) ✅  │    │
│  │                                                        │    │
│  │  POST /api/auth/login            (Public)             │    │
│  │    ├─ Find user by email                            │    │
│  │    ├─ Verify password with bcrypt.compare()        │    │
│  │    └─ Generate JWT token                           │    │
│  │                                                        │    │
│  │  POST /api/auth/admin/login      (Public)             │    │
│  │    ├─ Find user by email                            │    │
│  │    ├─ Check if role === 'admin' ✅                 │    │
│  │    └─ Generate JWT token                           │    │
│  │                                                        │    │
│  │  POST /api/auth/admin/register   (Protected ✅)      │    │
│  │    ├─ Auth middleware extracts user                 │    │
│  │    ├─ Check if user.role === 'admin' ✅            │    │
│  │    ├─ Verify secret key                            │    │
│  │    └─ Create admin user                            │    │
│  │                                                        │    │
│  └────────────────────────────────────────────────────────┘    │
│                          │                                      │
│  ┌──────────────────────▼─────────────────────────────────┐    │
│  │       Middleware                                      │    │
│  ├────────────────────────────────────────────────────────┤    │
│  │                                                        │    │
│  │  auth.js (For protected routes):                      │    │
│  │    ├─ Extract token from Authorization header       │    │
│  │    ├─ Verify token with JWT                         │    │
│  │    ├─ Extract userId from decoded token            │    │
│  │    ├─ Find user in database                         │    │
│  │    └─ Set req.user = { full user object } ✅       │    │
│  │                                                        │    │
│  └────────────────────────────────────────────────────────┘    │
│                          │                                      │
│  ┌──────────────────────▼─────────────────────────────────┐    │
│  │       Models (Mongoose)                               │    │
│  ├────────────────────────────────────────────────────────┤    │
│  │                                                        │    │
│  │  User Model:                                          │    │
│  │    ├─ name: String                                   │    │
│  │    ├─ email: String (unique)                         │    │
│  │    ├─ password: String                               │    │
│  │    ├─ address: String                                │    │
│  │    ├─ phone: String                                  │    │
│  │    ├─ role: String (user|admin)                      │    │
│  │    ├─ createdAt: Date                                │    │
│  │    └─ pre('save'): Hash password ✅                 │    │
│  │                                                        │    │
│  └────────────────────────────────────────────────────────┘    │
│                          │                                      │
└──────────────────────────┼──────────────────────────────────────┘
                          │
                          │ Database Connection
                          │
┌─────────────────────────▼──────────────────────────────────────┐
│                   MongoDB                                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  DATABASE: inventoryms                                          │
│                                                                 │
│  Collection: users                                              │
│  ┌────────────────────────────────────────────────────────┐    │
│  │ Document Example:                                      │    │
│  │ {                                                      │    │
│  │   _id: ObjectId(...),                                 │    │
│  │   name: "John Doe",                                   │    │
│  │   email: "john@example.com",                          │    │
│  │   password: "$2a$10$hash...",        (Hashed ✅)     │    │
│  │   address: "123 Main St",                             │    │
│  │   phone: "555-1234",                                  │    │
│  │   role: "user",                                       │    │
│  │   isActive: true,                                     │    │
│  │   createdAt: ISODate(...),                            │    │
│  │   updatedAt: ISODate(...)                             │    │
│  │ }                                                      │    │
│  └────────────────────────────────────────────────────────┘    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Registration Flow - Fixed

```
┌─────────────────────────────────────────────────────────────────┐
│                    USER REGISTRATION FLOW                       │
└─────────────────────────────────────────────────────────────────┘

     FRONTEND                          BACKEND                    DATABASE
        │                                │                           │
        │ 1. User fills form             │                           │
        │    Name, Email, Password,      │                           │
        │    Confirm Password, Address   │                           │
        │                                │                           │
        │ 2. Submit form                 │                           │
        │────────────────────────────────┤                           │
        │  POST /api/auth/register       │                           │
        │  {                             │                           │
        │    name, email, password,      │                           │
        │    address, phone              │                           │
        │  }                             │                           │
        │                                │ 3. Validate input         │
        │                                │    ✓ All fields present   │
        │                                │    ✓ Email valid          │
        │                                │    ✓ Password 6+ chars    │
        │                                │                           │
        │                                │ 4. Check duplicate        │
        │                                │────────────────────────────
        │                                │    User.findOne({email})  │
        │                                │◄───────────────────────────
        │                                │    user NOT found ✓       │
        │                                │                           │
        │                                │ 5. Create User object     │
        │                                │    password: plain text   │
        │                                │    (NOT hashed yet!) ✅   │
        │                                │                           │
        │                                │ 6. Call user.save()       │
        │                                │────────────────────────────
        │                                │ pre('save') hook runs:    │
        │                                │   bcrypt.hash(password)   │
        │                                │◄───────────────────────────
        │                                │    password: hashed ✓     │
        │                                │                           │
        │                                │ 7. Save to MongoDB        │
        │                                │────────────────────────────
        │                                │    Insert user document   │
        │                                │◄───────────────────────────
        │                                │    Saved successfully ✓   │
        │                                │                           │
        │                                │ 8. Generate JWT token     │
        │                                │    payload: {             │
        │                                │      userId: _id,         │
        │                                │      role: 'user',        │
        │                                │      exp: 24h             │
        │                                │    }                      │
        │                                │                           │
        │ 9. Return response             │                           │
        │◄───────────────────────────────│                           │
        │ {                              │                           │
        │   success: true,               │                           │
        │   message: "...",              │                           │
        │   user: { id, name, ... },     │                           │
        │   token: "eyJh..."             │                           │
        │ }                              │                           │
        │                                │                           │
        │ 10. Store token in localStorage
        │     localStorage.setItem('token', token)                   │
        │     localStorage.setItem('user', user)                     │
        │     localStorage.setItem('userType', 'user')               │
        │                                │                           │
        │ 11. Update auth state          │                           │
        │     setUser(user)              │                           │
        │     setUserType('user')        │                           │
        │                                │                           │
        │ 12. Redirect to dashboard      │                           │
        │     navigate('/user/dashboard')│                           │
        │                                │                           │
        │ 13. Show success message       │                           │
        │     "✅ You are now logged in" │                           │
        │                                │                           │
     ✅ COMPLETE - USER CAN ACCESS DASHBOARD IMMEDIATELY

```

---

## 3. Admin Registration Flow - Fixed

```
┌──────────────────────────────────────────────────────────────────┐
│                   ADMIN REGISTRATION FLOW                        │
│                 (Requires logged-in admin)                       │
└──────────────────────────────────────────────────────────────────┘

     FRONTEND                          BACKEND                    DATABASE
        │                                │                           │
        │ PRECONDITION: Admin logged in  │                           │
        │ localStorage: {                │                           │
        │   token: "eyJh...",            │                           │
        │   user: { role: 'admin' },     │                           │
        │   userType: 'admin'            │                           │
        │ }                              │                           │
        │                                │                           │
        │ 1. Admin fills registration    │                           │
        │    form for new admin          │                           │
        │                                │                           │
        │ 2. Submit form                 │                           │
        │────────────────────────────────┤                           │
        │  POST /api/auth/admin/register │                           │
        │  Authorization: Bearer {token} │                           │
        │  {                             │                           │
        │    name, email, password,      │                           │
        │    address, secretKey          │                           │
        │  }                             │                           │
        │                                │ 3. auth middleware        │
        │                                │    intercepts request      │
        │                                │    ├─ Extract token       │
        │                                │    ├─ Verify with JWT     │
        │                                │    └─ Extract userId      │
        │                                │                           │
        │                                │ 4. Find user by userId    │
        │                                │────────────────────────────
        │                                │    User.findById(userId)  │
        │                                │◄───────────────────────────
        │                                │    Found: {               │
        │                                │      name: "Admin",       │
        │                                │      role: "admin", ✅    │
        │                                │      ...                  │
        │                                │    }                      │
        │                                │                           │
        │                                │ 5. Set req.user = user    │
        │                                │    Pass to route handler ✅
        │                                │                           │
        │                                │ 6. Check admin role       │
        │                                │    if (req.user.role      │
        │                                │        !== 'admin') ✅    │
        │                                │        return 403         │
        │                                │                           │
        │                                │ 7. Validate secret key    │
        │                                │    if (secretKey !==      │
        │                                │        'ADMIN_SECRET_..') │
        │                                │        return 403         │
        │                                │                           │
        │                                │ 8. Check duplicate email  │
        │                                │────────────────────────────
        │                                │    User.findOne({email})  │
        │                                │◄───────────────────────────
        │                                │    NOT found ✓            │
        │                                │                           │
        │                                │ 9. Create admin user      │
        │                                │    password: plain        │
        │                                │    role: 'admin'          │
        │                                │                           │
        │                                │ 10. Save to database      │
        │                                │────────────────────────────
        │                                │ pre('save'): hash password
        │                                │◄───────────────────────────
        │                                │    Saved successfully ✓   │
        │                                │                           │
        │ 11. Return success response    │                           │
        │◄───────────────────────────────│                           │
        │ {                              │                           │
        │   success: true,               │                           │
        │   message: "...",              │                           │
        │   user: { id, name, ... }      │                           │
        │ }                              │                           │
        │                                │                           │
        │ 12. Show success message       │                           │
        │     "✅ Admin created!"        │                           │
        │                                │                           │
        │ 13. Clear form                 │                           │
        │                                │                           │
        │ 14. New admin can now          │                           │
        │     login at /admin/login      │                           │
        │                                │                           │
     ✅ COMPLETE - NEW ADMIN ACCOUNT CREATED

```

---

## 4. Login Verification Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                      LOGIN FLOW                                 │
└─────────────────────────────────────────────────────────────────┘

     FRONTEND                          BACKEND                    DATABASE
        │                                │                           │
        │ 1. User enters email & pwd     │                           │
        │    (or admin enters creds)     │                           │
        │                                │                           │
        │ 2. Submit login form           │                           │
        │────────────────────────────────┤                           │
        │  POST /api/auth/login          │ (or /admin/login)        │
        │  {                             │                           │
        │    email: "user@ex.com",       │                           │
        │    password: "plain text"      │                           │
        │  }                             │                           │
        │                                │ 3. Validate input         │
        │                                │    ✓ Email present        │
        │                                │    ✓ Password present     │
        │                                │                           │
        │                                │ 4. Find user              │
        │                                │────────────────────────────
        │                                │    User.findOne({email})  │
        │                                │◄───────────────────────────
        │                                │    Found ✓                │
        │                                │    {                      │
        │                                │      password: "$2a$..."  │
        │                                │      (bcrypt hash)        │
        │                                │    }                      │
        │                                │                           │
        │                                │ 5. Verify password        │
        │                                │    bcrypt.compare(        │
        │                                │      "plain text",        │
        │                                │      "$2a$..."           │
        │                                │    )                      │
        │                                │    Result: true ✓         │
        │                                │                           │
        │                                │ 6. (Admin only)           │
        │                                │    Check role === admin   │
        │                                │    Role: 'admin' ✓        │
        │                                │                           │
        │                                │ 7. Generate JWT token     │
        │                                │    {                      │
        │                                │      userId: _id,         │
        │                                │      role: 'user'/'admin' │
        │                                │    }                      │
        │                                │                           │
        │ 8. Return success response     │                           │
        │◄───────────────────────────────│                           │
        │ {                              │                           │
        │   success: true,               │                           │
        │   message: "Login successful", │                           │
        │   user: { id, name, ... },     │                           │
        │   token: "eyJh..."             │                           │
        │ }                              │                           │
        │                                │                           │
        │ 9. Store token & user data     │                           │
        │    localStorage.setItem(...)   │                           │
        │                                │                           │
        │ 10. Update auth context        │                           │
        │                                │                           │
        │ 11. Redirect to dashboard      │                           │
        │     /user/dashboard            │                           │
        │     /admin/dashboard           │                           │
        │                                │                           │
     ✅ LOGIN SUCCESSFUL - AUTHENTICATED

```

---

## 5. Protected Route Flow

```
┌──────────────────────────────────────────────────────────────────┐
│                   PROTECTED ROUTE FLOW                           │
│           (Accessing dashboard or admin pages)                   │
└──────────────────────────────────────────────────────────────────┘

     FRONTEND                          BACKEND                    
        │                                │                        
        │ 1. Click "View Dashboard"      │                        
        │ navigate('/user/dashboard')    │                        
        │                                │                        
        │ 2. Check AuthContext           │                        
        │    isAuthenticated? ✓          │                        
        │    userType == 'user'? ✓       │                        
        │                                │                        
        │ 3. Render PrivateRoute         │                        
        │    <PrivateRoute role="user">  │                        
        │      <Dashboard />             │                        
        │    </PrivateRoute>             │                        
        │                                │                        
        │ 4. Dashboard makes API call    │                        
        │────────────────────────────────┤                        
        │  GET /api/products             │                        
        │  Authorization: Bearer {token} │                        
        │                                │ 5. auth middleware     
        │                                │    intercepts           
        │                                │    ├─ Extract token    
        │                                │    │  from Authorization
        │                                │    │  header            
        │                                │    │                    
        │                                │    ├─ Verify token     
        │                                │    │  jwt.verify()     
        │                                │    │  ✓ Valid          
        │                                │    │                    
        │                                │    ├─ Decode token     
        │                                │    │  {               
        │                                │    │    userId: "...", │
        │                                │    │    role: "user"  │
        │                                │    │  }               │
        │                                │    │                    
        │                                │    ├─ Find user        
        │                                │    │  User.findById()   
        │                                │    │  ✓ Found          
        │                                │    │                    
        │                                │    └─ Set req.user     
        │                                │       req.user = { ... }
        │                                │                        
        │                                │ 6. Call route handler
        │                                │    GET /products works
        │                                │                        
        │ 7. Return response             │                        
        │◄───────────────────────────────│                        
        │ { success: true, data: [...] } │                        
        │                                │                        
        │ 8. Render dashboard            │                        
        │    with product data           │                        
        │                                │                        
     ✅ AUTHORIZED & DATA LOADED

```

---

## 6. Error Handling Flow

```
┌──────────────────────────────────────────────────────────────────┐
│                   ERROR HANDLING FLOW                            │
└──────────────────────────────────────────────────────────────────┘

SCENARIO 1: Duplicate Email
─────────────────────────────
  POST /api/auth/register { email: "taken@ex.com" }
  ↓
  Backend: User.findOne({ email })
  ↓
  Found user with this email ✓
  ↓
  Return: 409 Conflict
  {
    success: false,
    message: "User already exists with this email"
  }
  ↓
  Frontend: Catch error
  ↓
  Display: "❌ User already exists with this email"


SCENARIO 2: Admin Registration Without Secret Key
──────────────────────────────────────────────────
  POST /api/auth/admin/register { secretKey: "wrong" }
  ↓
  Backend: Check secretKey
  ↓
  secretKey !== 'ADMIN_SECRET_2024'
  ↓
  Return: 403 Forbidden
  {
    success: false,
    message: "Invalid admin secret key"
  }
  ↓
  Frontend: Catch error
  ↓
  Display: "❌ Invalid admin secret key"


SCENARIO 3: Wrong Password on Login
────────────────────────────────────
  POST /api/auth/login { password: "wrong" }
  ↓
  Backend: bcrypt.compare(password, hashedPassword)
  ↓
  Result: false (passwords don't match)
  ↓
  Return: 400 Bad Request
  {
    success: false,
    message: "Invalid email or password"
  }
  ↓
  Frontend: Catch error
  ↓
  Display: "❌ Invalid email or password"


SCENARIO 4: Token Expired
────────────────────────
  GET /api/products (with expired token)
  ↓
  Backend: jwt.verify(token)
  ↓
  Error: TokenExpiredError
  ↓
  Return: 401 Unauthorized
  {
    success: false,
    message: "Your session has expired. Please login again."
  }
  ↓
  Frontend: 
    ├─ Clear localStorage
    ├─ Update auth state
    └─ Redirect to /login
  ↓
  Display: "⚠️ Session expired. Please login again."


SCENARIO 5: Server Error
────────────────────────
  POST /api/auth/register (database crash)
  ↓
  Backend: Catches error
  ↓
  Return: 500 Internal Server Error
  {
    success: false,
    message: "Server error during registration"
  }
  ↓
  Frontend: Catch error
  ↓
  Display: "❌ Server error. Please try again later."
```

---

## Summary of Fixed Issues

```
┌─────────────────────────────────────────────────────┐
│  BEFORE (Broken)      │  AFTER (Fixed)              │
├─────────────────────────────────────────────────────┤
│ ❌ Double hashing     │ ✅ Single hash (model hook) │
│ ❌ req.user.userId    │ ✅ req.user (full object)   │
│ ❌ No token returned  │ ✅ Token returned           │
│ ❌ No auto-login      │ ✅ Auto-login after reg     │
│ ❌ Wrong redirect     │ ✅ Redirect to dashboard    │
│ ❌ Generic errors     │ ✅ Specific error messages  │
│ ❌ 500 for all errors │ ✅ Proper HTTP status codes │
│ ❌ Manual hashing     │ ✅ Pre-save hook hashing    │
│ ❌ User DB not used   │ ✅ User DB used properly    │
└─────────────────────────────────────────────────────┘
```

All flows implemented and working ✅
