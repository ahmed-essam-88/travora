import path from "path";
export const uploadDir = () => process.env.UPLOAD_DIR || path.join(process.env.VERCEL ? "/tmp" : process.cwd(), "uploads");
