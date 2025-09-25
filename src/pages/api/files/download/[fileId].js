// Simplified download endpoint for evidence files
import fs from 'fs';
import path from 'path';
import { connectToDatabase } from '../../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import jwt from 'jsonwebtoken';

const JWT_SECRET =
  process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

// Verify admin token
const verifyAdminToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded.role === 'admin' ||
      decoded.role === 'investigator' ||
      decoded.role === 'superadmin'
      ? decoded
      : null;
  } catch (error) {
    return null;
  }
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const { fileId } = req.query;

    // Verify admin access
    const adminUser = verifyAdminToken(req);
    if (!adminUser) {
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

    // Connect to database
    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    console.log('Searching for file with ID:', fileId); // Debug log

    // Find the report containing this file - try both id and _id fields
    let report = await reportsCollection.findOne({
      'evidenceFiles.id': new ObjectId(fileId),
    });

    if (!report) {
      // Try searching with _id field instead
      report = await reportsCollection.findOne({
        'evidenceFiles._id': new ObjectId(fileId),
      });
    }

    if (!report) {
      console.log('No report found containing file with ID:', fileId);
      return res.status(404).json({
        success: false,
        message: 'File not found',
      });
    }

    console.log('Found report containing file:', report._id);

    // Find the specific file - try both id and _id fields
    let fileInfo = report.evidenceFiles.find(
      (f) => f.id && f.id.toString() === fileId
    );

    if (!fileInfo) {
      fileInfo = report.evidenceFiles.find(
        (f) => f._id && f._id.toString() === fileId
      );
    }

    if (!fileInfo) {
      console.log(
        'File not found. Available files in report:',
        report.evidenceFiles.map((f) => ({
          id: f.id,
          _id: f._id,
          filename: f.filename,
          originalName: f.originalName,
        }))
      );
      return res.status(404).json({
        success: false,
        message: 'File not found in report',
      });
    }

    console.log('Found file info:', {
      id: fileInfo.id,
      _id: fileInfo._id,
      filename: fileInfo.filename,
      originalName: fileInfo.originalName,
      path: fileInfo.path,
    });

    // Check if file exists on disk
    if (!fs.existsSync(fileInfo.path)) {
      console.log('File does not exist on disk at path:', fileInfo.path);
      return res.status(404).json({
        success: false,
        message: 'File no longer available on disk',
      });
    }

    // Stream file to client
    const fileStream = fs.createReadStream(fileInfo.path);

    // Set appropriate headers
    res.setHeader(
      'Content-Type',
      fileInfo.mimetype || 'application/octet-stream'
    );
    res.setHeader('Content-Length', fileInfo.size);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${fileInfo.originalName || fileInfo.filename}"`
    );

    // Log the download activity
    console.log(
      `📥 File downloaded by admin: ${adminUser.email}, File: ${
        fileInfo.originalName || fileInfo.filename
      }, ID: ${fileId}`
    );

    // Pipe the file stream to response
    fileStream.pipe(res);
  } catch (error) {
    console.error('Download error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to download file',
    });
  }
}
