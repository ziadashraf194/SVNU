const jwt = require("jsonwebtoken");

function authMiddleware(req, res, next) {
  try {
    const token = req.cookies.token; 

    if (!token) {
      return res.status(401).json({ status: "error", message: "Unauthorized" });
    }

    const decoded = jwt.verify(token, process.env.secretJwt);

    req.user = decoded;


    next(); 
  } catch (err) {
    return res.status(401).json({ status: "error", message: "Invalid token" });
  }
}

module.exports = authMiddleware;