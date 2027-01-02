const path = require("node:path");

function matchesHeader(bytes, type) {
  const header = bytes.subarray(0, 16).toString("hex");
  switch (type) {
    case "image/png": return header.startsWith("89504e470d0a1a0a");
    case "image/jpg":
    case "image/jpeg": return header.startsWith("ffd8ff");
    case "image/gif": return /^47494638(37|39)61/.test(header);
    case "image/webp": return header.startsWith("52494646") && header.slice(16, 24) === "57454250";
    case "image/avif": return /^66747970617669(66|73)/.test(header.slice(8));
    case "video/mp4": return header.slice(8, 16) === "66747970";
    case "video/webm": return header.startsWith("1a45dfa3");
    default: return false;
  }
}

function matchesFile(bytes, file) {
  const type = file.mimetype.toLowerCase();
  const extension = path.extname(file.originalname || "").slice(1).toLowerCase();
  const format = type.split("/")[1];
  const sameFormat = ["jpeg", "jpg"].includes(format)
    ? ["jpeg", "jpg", "jfif"].includes(extension) : format === extension;
  return sameFormat && matchesHeader(bytes, type);
}

// Inspect only a short prefix before handing the original stream to Multer's
// storage implementation. Do not buffer entire galleries or videos in memory.
function checkedStorage(storage) {
  return {
    _removeFile: storage._removeFile.bind(storage),
    _handleFile(req, file, done) {
      const input = file.stream;
      function inspect() {
        const bytes = input.read(16);
        if (!bytes && !input.readableEnded) return;
        input.off("readable", inspect);
        input.off("end", inspect);
        if (!bytes || bytes.length < 16 || !matchesFile(bytes, file)) {
          input.resume();
          return done(new Error("Unsupported file content."));
        }
        input.unshift(bytes);
        storage._handleFile(req, file, done);
      }
      input.on("readable", inspect);
      input.once("end", inspect);
    },
  };
}

module.exports = { matchesHeader, checkedStorage };
