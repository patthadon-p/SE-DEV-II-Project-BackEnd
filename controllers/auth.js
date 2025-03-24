const User = require('../models/User');

// @desc    Register user
// @route   POST /api/v1/auth/register
// @access  Public
exports.register = async (req, res, next) => {
    try {

        // Create user
        const user = await User.create(req.body);

        // Create token
        sendTokenResponse(user, 200, res);

    } catch (error) {
        console.log(`Registeration Error: ${error.message}`);
        res.status(400).json({
            success: false, 
            message: error.message || `Some error occurred while registering user`
        });
    }
};

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
exports.login = async (req, res, next) => {
    try {
        const {email, password} = req.body;
    
        // Validate email & password
        if (!email || !password) {
            return res.status(400).json({
                success: false, 
                message: 'Please provide an email and password'
            });
        }
    
        // Check for user
        const user = await User.findOne({email}).select('+password');
        if (!user) {
            return res.status(400).json({
                success: false, 
                message: 'Invalid credentials'
            });
        }
    
        // Check if password matches
        const isMatch = await user.matchPassword(password);
    
        if (!isMatch) {
            return res.status(401).json({
                success: false, 
                message: 'Invalid credentials'
            });
        }
    
        // Create token
        sendTokenResponse(user, 200, res);
    } catch (error) {
        console.log(`Login Error: ${error.message}`);
        return res.status(401).json({
            success: false,
            message: error.message || 'Cannot convert email or password to string'
        });
    }
};

// Get token from model, create cookie and send response
const sendTokenResponse = (user, statusCode, res) => {
    // Create token
    const token = user.getSignedJwtToken();

    const options = {
        expires: new Date(Date.now() + process.env.JWT_COOKIE_EXPIRE*24*60*60*1000),
        httpOnly: true
    };

    if (process.env.NODE_ENV === 'production'){
        options.secure = true;
    }

    res.status(statusCode).cookie('token', token, options).json({
        success: true,
        message: `User: ${user.name} with email: ${user.email} register successfully`,
        user: user,
        token
    });
};

// @desc    Get current Logged in user
// @route   POST /api/v1/auth/me
// @access  Private
exports.getMe = async(req, res, next) => {
    const user = await User.findById(req.user.id).populate('bookings');

    res.status(200).json({
        success: true,
        data: user
    });
};

// @desc    Log user out / Clear Cookie
// @route   GET /api/v1/auth/logout
// @access  Private
exports.logout = async(req, res, next) => {
    res.cookie('token', 'none', {
        expires: new Date(Date.now() + 100*1000),
        httpOnly: true
    });

    const user = await User.findById(req.user.id);

    res.status(200).json({
        success: true,
        message: `User: ${user.name} logged out successfully`,
        data: {}
    });
};

// @desc    Update user data
// @route   POST /api/v1/auth/update
// @access  Private
exports.update = async(req, res, next) => {
    try {
        let user = await User.findById(req.user.id).populate('bookings');

        user = await User.findByIdAndUpdate(req.user.id, req.body, {
            new: true,
            runValidators: true
        }).populate('bookings');

        // Create token
        sendTokenResponse(user, 200, res);

    } catch (error) {
        console.log(`Registeration Error: ${error.message}`);
        res.status(400).json({
            success: false,
            message: error.message || `Some error occurred while registering user`
        });
    }
};
