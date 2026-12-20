const User = require("../../modules/event-and-space/model/User");
const {
  getJwtSecret,
  signAccessToken,
  signRefreshToken,
  verifyJwt,
  getAccessTokenFromRequest,
} = require("../auth/sessionCookies");

// Validate JWT_SECRET is present at load time
getJwtSecret();

// Backwards-compatible aliases
const signToken = signAccessToken;
const verifyToken = verifyJwt;

// Middleware to protect routes (accepts Authorization Bearer or httpOnly access cookie)
const protect = async (req, res, next) => {
  const token = getAccessTokenFromRequest(req);
  const decoded = token ? verifyToken(token) : null;

  if (decoded && decoded.id && decoded.tokenType !== "refresh") {
    try {
      let user = await User.findById(decoded.id).select("-password").maxTimeMS(2500);
      // Unified cross-module fallback: if token came from Academy collection, resolve by email
      if (!user && decoded.email) {
        user = await User.findOne({ email: String(decoded.email).toLowerCase().trim() })
          .select("-password")
          .maxTimeMS(2500);
      }
      if (!user) {
        return res.status(401).json({ success: false, message: "Not authorized, user no longer exists" });
      }
      if (
        typeof decoded.tokenVersion === "number" &&
        (user.tokenVersion || 0) !== decoded.tokenVersion
      ) {
        return res.status(401).json({ success: false, message: "Session expired or revoked, please log in again" });
      }
      req.user = user;
      return next();
    } catch (error) {
      return res.status(503).json({
        success: false,
        message: "Authentication service temporarily unavailable. Please try again.",
      });
    }
  }

  return res.status(401).json({ success: false, message: "Not authorized, please log in" });
};

// Middleware to restrict access to specified roles (RBAC)
const authorize = (...roles) => {
  return (req, res, next) => {
    const userRole = req.user?.role;
    if (!req.user || (roles.length > 0 && !roles.includes(userRole))) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access denied for role '${userRole || "unauthenticated"}'. Required role: [${roles.join(", ")}]`,
      });
    }
    next();
  };
};

module.exports = {
  signToken,
  signRefreshToken,
  verifyToken,
  protect,
  authorize,
};
