const central = user => ["admin", "super_admin"].includes(user?.role);

function canManage(user, ...permissions) {
  if (central(user)) return true;
  return user?.role === "branch_admin" && typeof user.branch === "string" &&
    Boolean(user.branch.trim()) && Array.isArray(user.permissions) &&
    permissions.some(permission => user.permissions.includes(permission));
}

function requirePermission(...permissions) {
  return (req, res, next) => {
    if (canManage(req.user, ...permissions)) return next();
    req.log?.warn({ event: "branch_access_denied", requestId: req.id }, "Permission denied");
    return res.status(403).json({ success: false, message: "Permission denied." });
  };
}

// Call after permission checks. A missing assignment must never widen the query.
function branchFilter(user) {
  if (central(user)) return {};
  if (user?.role === "branch_admin" && typeof user.branch === "string" && user.branch.trim()) {
    return { branch: user.branch.trim() };
  }
  throw Object.assign(new Error("No branch assigned"), { status: 403 });
}

module.exports = { canManage, requirePermission, branchFilter };
