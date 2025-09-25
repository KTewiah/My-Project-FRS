// CORS support for all origins
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '1mb',
    },
    externalResolver: true,
  },
};

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}
// Safety Tips API endpoint
// Handles CRUD operations for fraud prevention tips

import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import jwt from 'jsonwebtoken';

const JWT_SECRET =
  process.env.JWT_SECRET || 'fraud-reporting-system-secret-key-2024';

// Helper function to verify JWT token
const verifyToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.substring(7);
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

export default async function handler(req, res) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }
  const { method } = req;

  // Set a reasonable timeout for API responses
  res.socket.setTimeout(60000); // 60 seconds

  try {
    // Add connection timeout for database
    const connectionTimeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Database connection timeout')), 10000)
    );

    const dbConnection = connectToDatabase();
    const { db } = await Promise.race([dbConnection, connectionTimeout]);

    switch (method) {
      case 'GET':
        return await handleGetTips(req, res, db);
      case 'POST':
        return await handleCreateTip(req, res, db);
      case 'PUT':
        return await handleUpdateTip(req, res, db);
      case 'DELETE':
        return await handleDeleteTip(req, res, db);
      default:
        res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
        return res.status(405).json({ message: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Tips API error:', error);
    if (error.stack) {
      console.error('Stack trace:', error.stack);
    }
    return res.status(500).json({
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
}

// Get tips (with optional filtering)
async function handleGetTips(req, res, db) {
  try {
    const startTime = Date.now();
    const { category, search, limit = 50, page = 1 } = req.query;

    // Public GET: No authentication required for viewing tips
    // Only admin/investigator can see inactive tips
    const user = verifyToken(req);
    const isAdmin =
      user &&
      (user.role === 'admin' ||
        user.role === 'superadmin' ||
        user.role === 'investigator');

    // If not admin, only show active tips
    const filter = isAdmin ? {} : { isActive: true };

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { details: { $regex: search, $options: 'i' } },
      ];
    }

    // Calculate pagination
    const limitNum = parseInt(limit);
    const pageNum = parseInt(page);
    const skip = (pageNum - 1) * limitNum;

    console.log('Query preparation time:', Date.now() - startTime, 'ms');
    const queryStart = Date.now();

    // Use aggregation pipeline for better performance with timeout
    const pipeline = [
      { $match: filter },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          tips: [{ $skip: skip }, { $limit: limitNum }],
          totalCount: [{ $count: 'count' }],
        },
      },
    ];

    // Add query timeout protection
    const queryTimeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Database query timeout')), 30000)
    );

    const dbQuery = db.collection('safety_tips').aggregate(pipeline).toArray();

    const result = await Promise.race([dbQuery, queryTimeout]);
    console.log('Database query time:', Date.now() - queryStart, 'ms');

    const tips = result[0]?.tips || [];
    const total = result[0]?.totalCount[0]?.count || 0;

    // Get categories count only for admin requests with timeout protection
    let categories = [];
    if (isAdmin) {
      try {
        const categoriesTimeout = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Categories query timeout')), 10000)
        );

        const categoriesQuery = db
          .collection('safety_tips')
          .aggregate([
            { $match: { isActive: true } },
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
          ])
          .toArray();

        categories = await Promise.race([categoriesQuery, categoriesTimeout]);
      } catch (categoriesError) {
        console.warn(
          'Categories query failed, proceeding without categories:',
          categoriesError.message
        );
        categories = [];
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        tips,
        pagination: {
          current: pageNum,
          limit: limitNum,
          total: Math.ceil(total / limitNum),
          totalTips: total,
        },
        categories,
      },
      message: 'Tips retrieved successfully',
    });
  } catch (error) {
    console.error('Error fetching tips:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch tips',
    });
  }
}

// Create new tip (admin only)
async function handleCreateTip(req, res, db) {
  try {
    // Verify admin authentication using JWT token
    const user = verifyToken(req);
    console.log('🔍 Tips API - Creating tip. User:', user);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required',
      });
    }

    // Check if user has admin privileges
    if (!['admin', 'superadmin', 'investigator'].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Admin privileges required',
      });
    }

    const { title, description, category, details, icon, tags = [] } = req.body;

    // Validate required fields
    if (!title || !description || !category) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, and category are required',
      });
    }

    // Validate details array
    if (!details || !Array.isArray(details) || details.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one detail point is required',
      });
    }

    // Create tip object
    const tipData = {
      title: title.trim(),
      description: description.trim(),
      category: category.toLowerCase().trim(),
      details: details
        .map((detail) => detail.trim())
        .filter((detail) => detail.length > 0),
      icon: icon || 'fas fa-shield-alt',
      tags: Array.isArray(tags)
        ? tags.map((tag) => tag.trim()).filter((tag) => tag.length > 0)
        : [],
      isActive: true,
      views: 0,
      likes: 0,
      author: {
        email: user.email,
        name: user.firstName || user.email.split('@')[0],
        id: user.userId,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Insert tip into database
    const result = await db.collection('safety_tips').insertOne(tipData);

    // Log admin activity
    await db.collection('admin_activities').insertOne({
      adminEmail: user.email,
      action: 'CREATE_TIP',
      details: {
        tipId: result.insertedId,
        title: tipData.title,
        category: tipData.category,
      },
      timestamp: new Date(),
      ip: req.headers['x-forwarded-for'] || req.connection.remoteAddress,
    });

    return res.status(201).json({
      success: true,
      data: {
        tipId: result.insertedId,
        tip: tipData,
      },
      message: 'Safety tip created successfully',
    });
  } catch (error) {
    console.error('Error creating tip:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create tip',
    });
  }
}

// Update tip (admin only)
async function handleUpdateTip(req, res, db) {
  try {
    const { tipId } = req.query;

    // Verify admin authentication using JWT token
    const user = verifyToken(req);
    console.log('🔍 Tips API - Updating tip. User:', user);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required',
      });
    }

    // Check if user has admin privileges
    if (!['admin', 'superadmin', 'investigator'].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Admin privileges required',
      });
    }

    // Validate tip ID
    if (!tipId || !ObjectId.isValid(tipId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid tip ID required',
      });
    }

    const { title, description, category, details, icon, tags, isActive } =
      req.body;

    // Build update object
    const updateData = {
      updatedAt: new Date(),
    };

    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description.trim();
    if (category !== undefined)
      updateData.category = category.toLowerCase().trim();
    if (details !== undefined)
      updateData.details = details
        .map((detail) => detail.trim())
        .filter((detail) => detail.length > 0);
    if (icon !== undefined) updateData.icon = icon;
    if (tags !== undefined)
      updateData.tags = Array.isArray(tags)
        ? tags.map((tag) => tag.trim()).filter((tag) => tag.length > 0)
        : [];
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);

    // Update tip
    const result = await db
      .collection('safety_tips')
      .updateOne({ _id: new ObjectId(tipId) }, { $set: updateData });

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Tip not found',
      });
    }

    // Log admin activity
    await db.collection('admin_activities').insertOne({
      adminEmail: user.email,
      action: 'UPDATE_TIP',
      details: {
        tipId: tipId,
        updates: Object.keys(updateData).filter((key) => key !== 'updatedAt'),
      },
      timestamp: new Date(),
      ip: req.headers['x-forwarded-for'] || req.connection.remoteAddress,
    });

    return res.status(200).json({
      success: true,
      message: 'Tip updated successfully',
    });
  } catch (error) {
    console.error('Error updating tip:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update tip',
    });
  }
}

// Delete tip (admin only - soft delete)
async function handleDeleteTip(req, res, db) {
  try {
    const { tipId } = req.query;

    // Verify admin authentication using JWT token
    const user = verifyToken(req);
    console.log('🔍 Tips API - Deleting tip. User:', user);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required',
      });
    }

    // Check if user has admin privileges
    if (!['admin', 'superadmin', 'investigator'].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Admin privileges required',
      });
    }

    // Validate tip ID
    if (!tipId || !ObjectId.isValid(tipId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid tip ID required',
      });
    }

    // Check if tip exists
    const existingTip = await db.collection('safety_tips').findOne({
      _id: new ObjectId(tipId),
    });

    if (!existingTip) {
      return res.status(404).json({
        success: false,
        message: 'Tip not found',
      });
    }

    // Soft delete (mark as inactive)
    const result = await db.collection('safety_tips').updateOne(
      { _id: new ObjectId(tipId) },
      {
        $set: {
          isActive: false,
          deletedAt: new Date(),
          deletedBy: user.email,
        },
      }
    );

    // Log admin activity
    await db.collection('admin_activities').insertOne({
      adminEmail: user.email,
      action: 'DELETE_TIP',
      details: {
        tipId: tipId,
        title: existingTip.title,
        category: existingTip.category,
      },
      timestamp: new Date(),
      ip: req.headers['x-forwarded-for'] || req.connection.remoteAddress,
    });

    return res.status(200).json({
      success: true,
      message: 'Tip deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting tip:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete tip',
    });
  }
}
