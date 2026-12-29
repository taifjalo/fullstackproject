const jwt = require("jsonwebtoken");

// Lets a request through only if it carries a valid login token.
// Expected header: "Authorization: Bearer <token>"
function verifyToken(request, response, next) {
  const authHeader = request.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return response
      .status(401)
      .json({ message: "Token is missing or not provided" });
  }

  jwt.verify(token, process.env.SECRETKEY, (error, user) => {
    if (error) {
      return response.status(403).json({ message: "Invalid token" });
    }

    request.user = user;
    next();
  });
}

module.exports = verifyToken;
