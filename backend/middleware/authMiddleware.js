const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  // 1. Look for the token in the headers
  const authHeader = req.header('Authorization');
  
  // 2. Format is usually "Bearer [token]", so we split it to just get the token
  const token = authHeader && authHeader.split(' ')[1]; 

  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  try {
    // 3. Crack open the token to read the data inside
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
    
    // 4. In our authRoutes.js, we saved the ID inside { id: user._id }.
    // So we must assign `decoded.id` to req.user!
    req.user = decoded.id; 
    
    next(); // Tell Node.js to move on to the next function
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

module.exports = authMiddleware;