const express = require('express');
const router = express.Router();
const validator = require('validator');
const bcrypt = require("bcrypt");
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const authMiddleware = require('../middleware/authentication')

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.AUTH_EMAIL, 
        pass: process.env.AUTH_PASS,
    }
});

// router.post('/register', async (req, res) => {
//     try {
//         const { name, email, password } = req.body; 

//         if (!name || !email || !password) {
//             return res.status(400).json({ status: "error", message: "required fields: name, email, password" });
//         }   
        
//         if (!validator.isEmail(email)) {
//             return res.status(400).json({ status: "error", message: "invalid email" });
//         }

//         if (!validator.isStrongPassword(password, { minLength: 8, minLowercase: 0, minUppercase: 1, minNumbers: 1, minSymbols: 1 })) {
//             return res.status(400).json({ status: "error", error: "The password is very weak." });
//         }

//         const existUser = await User.findOne({ email });

//         if (existUser) {
//             const mailOptions = {
//                 from: process.env.AUTH_EMAIL,
//                 to: email,
//                 subject: 'Attempt to create a new account',
//                 text: `Hello ${existUser.name}, you tried to register using this email, but you already have an account.`
//             };
//             transporter.sendMail(mailOptions);

//             return res.status(200).json({
//                 status: "success",
//                 message: "If the email address is correct, you will receive follow-up instructions immediately."
//             });
//         }

//         const otp = Math.floor(100000 + Math.random() * 900000).toString();

//         const hashedPassword = await bcrypt.hash(password, 10);

//         const user = new User({
//             name,
//             email,
//             password: hashedPassword,
//         });
        
//         await user.save();
        
//         const token = jwt.sign(
//             { _id: user._id, name: user.name, email: user.email , role: user.role }, 
//             process.env.secretJwt, 
//             { expiresIn: "1d" }
//         );

//         res.cookie('token', token, {
//             httpOnly: true,
//             secure: process.env.NODE_ENV === 'production', 
//             sameSite: 'Strict', 
//             maxAge: 24 * 60 * 60 * 1000 
//         });
      
//         const mailOptions = {
//             from: process.env.AUTH_EMAIL,
//             to: email,
//             subject: 'Your verification code',
//             text: `Your verification code is: ${otp}.`
//         };
        
//         await transporter.sendMail(mailOptions);

//         res.status(201).json({ 
//             status: "success", 
//             message: "Registration successful. Please check your email for the verification code." 
//         });

//     } catch (error) {
//         console.error(error); 
//         res.status(500).json({ status: "error", message: "Internal Server Error" });
//     }
// });


// router.post('/verify-otp', async (req, res) => {
//     try {
//         const { email, otp } = req.body;

//         if (!email || !otp) {
//             return res.status(400).json({ status: "error", message: "Email and OTP are required" });
//         }

//         const user = await User.findOne({ email }).select('+otp +isVerified');

//         if (!user) {
//             return res.status(404).json({ status: "error", message: "User not found" });
//         }

//       if (String(user.otp) !== String(otp)) {
//     return res.status(400).json({ status: "error", message: "Invalid verification code" });
// }

//         user.isVerified = true;
//         user.otp = undefined; 
//         await user.save();

//         const token = jwt.sign(
//             { _id: user._id, name: user.name, email: user.email, isVerified: true },
//             process.env.secretJwt,
//             { expiresIn: "1d" }
//         );

//         res.cookie('token', token, {
//             httpOnly: true,
//             secure: process.env.NODE_ENV === 'production',
//             sameSite: 'Strict',
//             maxAge: 24 * 60 * 60 * 1000 
//         });

//         res.status(200).json({
//             status: "success",
//             message: "Email verified successfully. You are now logged in.",
//             user: {
//                 id: user._id,
//                 name: user.name,
//                 isVerified: true
//             }
//         });

//     } catch (error) {
//         console.error(error);
//         res.status(500).json({ status: "error", message: "Internal server error" });
//     }
// });

router.post('/login', async (req, res) => {
    try {
        const { code, password } = req.body;

        if (!code || !password) {
            return res.status(400).json({ status: "error", message: "Please provide email and password" });
        }

        const user = await User.findOne({ code }).select('+password');
        
        if (!user) {
            return res.status(401).json({ status: "error", message: "Invalid code or password" });
        }
              if (!user.password) {
    if (password === user.NationalID) {
        const token = jwt.sign(
            { _id: user._id, name: user.name, role: user.role,  code: user.code , image: user.image},
            process.env.secretJwt,
            { expiresIn: "2h" }
        );

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'Strict',
            maxAge: 2 * 60 * 60 * 1000
        });

        return res.status(200).json({ status: "success", message: "First time login" });
    } else {
        return res.status(401).json({ status: "error", message: "Invalid code or password" });
    }
}

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(401).json({ status: "error", message: "Invalid email or password" });
        }


        const token = jwt.sign(
            { _id: user._id, name: user.name, code: user.code ,image: user.image, role: user.role },
            process.env.secretJwt,
            { expiresIn: "8h" }
        );

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'Strict',
            maxAge: 8 * 60 * 60 * 1000 
        });

        res.status(200).json({
            status: "success",
            message: "Logged in successfully",
            user: { id: user._id, name: user.name, code: user.code , image: user.image, role: user.role }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ status: "error", message: "Internal server error" });
    }
});


router.post('/first-time', async (req, res) => {
try {

    newPassword = req.body.password;
    code = req.body.code;
 user = await User.findOne({ code }).select('+password');
 if(user.password){
    return res.status(400).json({ status: "error", message: "You have already set a password" });
 }
    if (!newPassword) {
        return res.status(400).json({ status: "error", message: "Please provide a new password" });
    }   
        if (!validator.isStrongPassword(newPassword, { minLength: 8, minLowercase: 0, minUppercase: 1, minNumbers: 1, minSymbols: 1 })) {
     return res.status(400).json({ status: "error", message: "Password is not strong enough" });
        }
        newPassword = await bcrypt.hash(newPassword, 10);
        user.password = newPassword;
        user.save();
        
    res.status(200).json({ status: "success", message: "Password updated successfully" });
} catch (error) {
    console.error(error);
    res.status(500).json({ status: "error", message: "Internal server error" });
}
});

router.post('/logout', (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'Strict'
    });
    res.status(200).json({ status: "success", message: "Logged out successfully" });
});


router.post('/re-password',authMiddleware, async (req, res) => {
        newPassword = req.body.password;
        user = await User.findById(req.user._id).select('+password');
        if (!newPassword) {
            return res.status(400).json({ status: "error", message: "Please provide a new password" });
        }   
            if (!validator.isStrongPassword(newPassword, { minLength: 8, minLowercase: 0, minUppercase: 1, minNumbers: 1, minSymbols: 1 })) {
         return res.status(400).json({ status: "error", message: "Password is not strong enough" });
            }
            newPassword = await bcrypt.hash(newPassword, 10);
            user.password = newPassword;
            user.save();
        
    res.status(200).json({ status: "success", message: "Password updated successfully" });
});

module.exports = router;