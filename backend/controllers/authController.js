import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import User from '../models/User.js';

//Generate JWT token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || "7d",
    });
};

//@desc     Register new User
//@route    POST /api/auth/register
//@access   Public
export const register = async (req, res, next) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                error: errors.array()[0].msg,
                statusCode: 400
            });
        }

        const { username, email, password } = req.body;

        //Check if user exists
        const userExists = await User.findOne({ $or: [{ email }] });

        if (userExists) {
            return res.status(400).json({
                success: false,
                error:
                    userExists.email === email ?
                        "Email already registered"
                        : "Username Already Taken",
                statuscode: 400,
            });
        }

        // Create a User 
        const user = await User.create({
            username,
            email,
            password
        });

        //generate token 
        const token = generateToken(user._id);

        res.status(201).json({
            success: true,
            data: {
                user: {
                    id: user._id,
                    username: user.username,
                    email: user.email,
                    profileImage: user.profileImage,
                    createdAt: user.createdAt,
                },
                token,
            },
            message: "User Successfully Registered",
        });
    } catch (error) {
        next(error);
    }
};


//@desc     Login User
//@route    POST /api/auth/login
//@access   Public
export const login = async (req, res, next) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                error: errors.array()[0].msg,
                statusCode: 400
            });
        }

        const { email, password } = req.body;

        //Check the user (include password for comparison)
        const user = await User.findOne({ email }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                error: 'Invalid Credentials',
                statusCode: 401
            });
        }

        //Check password
        const isMatch = await user.matchPassword(password);


        if (!isMatch) {
            return res.status(401).json({
                success: false,
                error: 'Invalid Credentials',
                statusCode: 401
            });
        }

        //Generate token 
        const token = generateToken(user._id);
        return res.status(201).json({
            success: true,
            user: {
                _id: user._id,
                username: user.username,
                email: user.email,
                profileImage: user.profileImage,
            },
            token,
            message: "Login Successful",
        });
    } catch (error) {
        next(error);
    }
};


//@desc     Get User Profile
//@route    GET /api/auth/profile
//@access   Private
export const getProfile = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        res.status(201).json({
            success: true,
            data: {
                id: user._id,
                username: user.username,
                email: user.email,
                profileImage: user.profileImage,
                createAt: user.createdAt,
                updatedAt: user.updatedAt
            },
        });
    } catch (error) {
        next(error);
    }
};


//@desc     Update existing User
//@route    PUT /api/auth/profile
//@access   Private
export const updateProfile = async (req, res, next) => {
    try {
        const { username, email, profileImage } = req.body;

        const user = await User.findById(req.user._id);

        if (username) user.username = username;
        if (email) user.email = email;
        if (profileImage) user.profileImage = profileImage;

        await user.save();

        res.status(200).json({
            success: true,
            data: {
                _id: user._id,
                username: user.username,
                email: user.email,
                profileImage: user.profileImage,
            },
            message: "Profile updated successfully",
        });
    } catch (error) {
        next(error);
    }
};


//@desc     Change Password
//@route    POST /api/auth/change-password
//@access   Private
export const changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                error: 'Please provide current password ans new password',
                statuCode: 400
            });
        }

        const user = await User.findById(req.user._id).select("+password");

        //Check current password
        const isMatch = await user.matchPassword(currentPassword);

        if (!isMatch) {
            return res.status(401).json({
                success: true,
                error: 'Current password Invalid, please provide correct password',
                statusCode: 401,
            });
        }

        //Update password
        user.password = newPassword;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password changed successfully',
            statusCode: 200
        });
    } catch (error) {
        next(error);
    }
};