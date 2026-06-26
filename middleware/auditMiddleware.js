const { db } = require("../config/db");

const auditLog = (action, entity, getEntityId = null, getDescription = null) => {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = async (body) => {
      try {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const userId = req.user?.id || null;
          const userName = req.user?.name || null;
          const role = req.user?.role || null;

          const entityId = getEntityId
            ? getEntityId(req, body)
            : req.params?.id || req.params?.requestId || null;

          const description = getDescription
            ? getDescription(req, body)
            : null;

          const ip =
            req.headers["x-forwarded-for"]?.split(",")[0] ||
            req.socket?.remoteAddress ||
            null;

          await db().query(
            `INSERT INTO audit_logs (user_id, user_name, role, action, entity, entity_id, description, ip_address)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [userId, userName, role, action, entity, entityId, description, ip]
          );
        }
      } catch (err) {
        console.error("Audit log error:", err.message);
      }

      return originalJson(body);
    };

    next();
  };
};

module.exports = auditLog;