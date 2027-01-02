const prohibited = new Set(["__proto__", "prototype", "constructor"]);

// JSON payloads may include nested content blocks. Never accept query operators
// or dotted paths as client-controlled keys at any depth.
function validTree(root) {
  const pending = [[root, 0]];
  let count = 0;
  while (pending.length) {
    const [value, depth] = pending.pop();
    if (depth > 24) return false;
    if (value === null || typeof value !== "object") {
      if (typeof value === "number" && !Number.isFinite(value)) return false;
      if (typeof value === "string" && value.includes("\0")) return false;
      continue;
    }
    if (Array.isArray(value) && value.length > 5000) return false;
    for (const key in value) {
      if (!Object.hasOwn(value, key)) continue;
      if (++count > 25000 || key.length > 256 || prohibited.has(key) || /[.$\0]/.test(key)) return false;
      pending.push([value[key], depth + 1]);
    }
  }
  return true;
}

function validateRequest(req, res, next) {
  const query = Object.entries(req.query);
  const badQuery = query.length > 100 || query.some(([name, value]) =>
    prohibited.has(name) || /[.$\[\]\0]/.test(name) || name.length > 128 ||
    typeof value !== "string" || value.length > 4096 || value.includes("\0"));
  const body = req.body;
  if (badQuery || (body !== undefined &&
      (!body || typeof body !== "object" || Array.isArray(body) || !validTree(body)))) {
    req.log?.warn({ event: "invalid_request_shape", requestId: req.id }, "Request rejected");
    return res.status(400).json({ success: false, message: "Invalid request format.", requestId: req.id });
  }
  next();
}

module.exports = { validateRequest };
