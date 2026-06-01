const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "User belum login atau token tidak valid"
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied. Role tidak memiliki akses."
      });
    }

    next();
  };
};

module.exports = authorizeRoles;
