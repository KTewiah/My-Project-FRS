// STUDY NOTE: Secure file upload and download API endpoint
// Handles evidence file uploads and secure admin downloads

import { IncomingForm } from 'formidable';
import fs from 'fs';
import path from 'path';
import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const JWT_SECRET =
  process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

// STUDY NOTE: File upload configuration
const UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'evidence');
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'video/mp4',
  'video/mpeg',
  'video/quicktime',
];

// STUDY NOTE: Create upload directory if it doesn't exist
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// STUDY NOTE: Security helper - verify admin token
const verifyAdminToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded.role === 'admin' || decoded.role === 'investigator'
      ? decoded
      : null;
  } catch (error) {
    return null;
  }
};

// STUDY NOTE: Alternative admin verification using localStorage format
const verifyAdminSession = (req) => {
  // For current localStorage-based admin auth, we'll check a custom header
  const adminAuth = req.headers['x-admin-auth'];
  if (!adminAuth) return false;

  try {
    const parsedAuth = JSON.parse(adminAuth);
    const expires = new Date(parsedAuth.expires);
    const now = new Date();

    return expires > now && parsedAuth.user && parsedAuth.user.role === 'admin';
  } catch (error) {
    return false;
  }
};

// STUDY NOTE: Sanitize filename to prevent directory traversal
const sanitizeFilename = (filename) => {
  return filename
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .replace(/\.+/g, '.')
    .substring(0, 100);
};

// STUDY NOTE: Generate secure file hash
const generateFileHash = (filepath) => {
  const content = fs.readFileSync(filepath);
  return crypto.createHash('sha256').update(content).digest('hex');
};

// STUDY NOTE: Disable default body parser for file uploads
export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  if (req.method === 'POST') {
    // STUDY NOTE: Handle file upload
    try {
      const form = new IncomingForm({
        uploadDir: UPLOAD_DIR,
        keepExtensions: true,
        maxFileSize: MAX_FILE_SIZE,
        multiples: true,
      });

      const [fields, files] = await new Promise((resolve, reject) => {
        form.parse(req, (err, fields, files) => {
          if (err) reject(err);
          else resolve([fields, files]);
        });
      });

      const reportId = fields.reportId?.[0];
      if (!reportId || !ObjectId.isValid(reportId)) {
        return res.status(400).json({
          success: false,
          message: 'Valid report ID is required',
        });
      }

      const uploadedFiles = [];
      const fileArray = Array.isArray(files.evidence)
        ? files.evidence
        : [files.evidence];

      for (const file of fileArray) {
        if (!file) continue;

        // STUDY NOTE: Security validation
        if (!ALLOWED_TYPES.includes(file.mimetype)) {
          fs.unlinkSync(file.filepath); // Clean up
          return res.status(400).json({
            success: false,
            message: `File type ${file.mimetype} not allowed`,
          });
        }

        if (file.size > MAX_FILE_SIZE) {
          fs.unlinkSync(file.filepath); // Clean up
          return res.status(400).json({
            success: false,
            message: 'File size exceeds 10MB limit',
          });
        }

        // STUDY NOTE: Generate secure filename
        const sanitizedName = sanitizeFilename(
          file.originalFilename || 'evidence'
        );
        const fileExtension = path.extname(sanitizedName);
        const timestamp = Date.now();
        const randomId = crypto.randomBytes(8).toString('hex');
        const secureFilename = `${reportId}_${timestamp}_${randomId}${fileExtension}`;
        const finalPath = path.join(UPLOAD_DIR, secureFilename);

        // STUDY NOTE: Move file to secure location
        fs.renameSync(file.filepath, finalPath);

        // STUDY NOTE: Generate file hash for integrity
        const fileHash = generateFileHash(finalPath);

        const fileData = {
          id: new ObjectId(),
          originalName: file.originalFilename,
          filename: secureFilename,
          path: finalPath,
          size: file.size,
          mimetype: file.mimetype,
          hash: fileHash,
          uploadDate: new Date(),
          reportId: new ObjectId(reportId),
        };

        uploadedFiles.push(fileData);
      }

      // STUDY NOTE: Update report with file information
      const { db } = await connectToDatabase();
      const reportsCollection = db.collection('fraud_reports');

      await reportsCollection.updateOne(
        { _id: new ObjectId(reportId) },
        {
          $push: {
            evidenceFiles: { $each: uploadedFiles },
          },
          $set: {
            updatedAt: new Date(),
          },
        }
      );

      return res.status(200).json({
        success: true,
        message: 'Files uploaded successfully',
        files: uploadedFiles.map((f) => ({
          id: f.id,
          originalName: f.originalName,
          size: f.size,
          mimetype: f.mimetype,
          uploadDate: f.uploadDate,
        })),
      });
    } catch (error) {
      console.error('File upload error:', error);
      return res.status(500).json({
        success: false,
        message: 'File upload failed',
      });
    }
  } else if (req.method === 'GET') {
    // STUDY NOTE: Handle file download (admin only)
    try {
      const { fileId, reportId } = req.query;

      // STUDY NOTE: Verify admin access
      const isAdmin = verifyAdminSession(req) || verifyAdminToken(req);
      if (!isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Admin access required',
        });
      }

      if (!fileId || !ObjectId.isValid(fileId)) {
        return res.status(400).json({
          success: false,
          message: 'Valid file ID is required',
        });
      }

      // STUDY NOTE: Get file information from database
      const { db } = await connectToDatabase();
      const reportsCollection = db.collection('fraud_reports');

      const report = await reportsCollection.findOne({
        _id: new ObjectId(reportId),
        'evidenceFiles.id': new ObjectId(fileId),
      });

      if (!report) {
        return res.status(404).json({
          success: false,
          message: 'File not found',
        });
      }

      const fileInfo = report.evidenceFiles.find(
        (f) => f.id.toString() === fileId
      );
      if (!fileInfo) {
        return res.status(404).json({
          success: false,
          message: 'File not found in report',
        });
      }

      // STUDY NOTE: Security check - verify file still exists and hash matches
      if (!fs.existsSync(fileInfo.path)) {
        return res.status(404).json({
          success: false,
          message: 'File no longer available',
        });
      }

      const currentHash = generateFileHash(fileInfo.path);
      if (currentHash !== fileInfo.hash) {
        return res.status(500).json({
          success: false,
          message: 'File integrity check failed',
        });
      }

      // STUDY NOTE: Stream file to client
      const fileStream = fs.createReadStream(fileInfo.path);
      res.setHeader('Content-Type', fileInfo.mimetype);
      res.setHeader('Content-Length', fileInfo.size);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${fileInfo.originalName}"`
      );
      res.setHeader('X-File-Hash', fileInfo.hash);

      fileStream.pipe(res);

      // STUDY NOTE: Log download for audit trail
      const auditCollection = db.collection('file_downloads');
      await auditCollection.insertOne({
        fileId: new ObjectId(fileId),
        reportId: new ObjectId(reportId),
        downloadedBy: isAdmin.userId || 'admin',
        downloadDate: new Date(),
        ipAddress:
          req.headers['x-forwarded-for'] || req.connection.remoteAddress,
        userAgent: req.headers['user-agent'],
      });
    } catch (error) {
      console.error('File download error:', error);
      return res.status(500).json({
        success: false,
        message: 'File download failed',
      });
    }
  } else {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed',
    });
  }
}
