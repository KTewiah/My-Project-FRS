// Individual Tip API endpoint
// Handles operations on specific tips by ID

import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';

export default async function handler(req, res) {
  const { method, query } = req;
  const { id } = query;

  // Validate tip ID
  if (!id || !ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: 'Valid tip ID required',
    });
  }

  try {
    const { db } = await connectToDatabase();

    switch (method) {
      case 'GET':
        return await handleGetTip(req, res, db, id);
      case 'PUT':
        return await handleUpdateTip(req, res, db, id);
      case 'DELETE':
        return await handleDeleteTip(req, res, db, id);
      case 'PATCH':
        return await handleTipAction(req, res, db, id);
      default:
        res.setHeader('Allow', ['GET', 'PUT', 'DELETE', 'PATCH']);
        return res.status(405).json({ message: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Tip API error:', error);
    return res.status(500).json({
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}

// Get specific tip
async function handleGetTip(req, res, db, tipId) {
  try {
    const tip = await db.collection('safety_tips').findOne({
      _id: new ObjectId(tipId),
      isActive: true,
    });

    if (!tip) {
      return res.status(404).json({
        success: false,
        message: 'Tip not found',
      });
    }

    // Increment view count (non-blocking)
    db.collection('safety_tips')
      .updateOne({ _id: new ObjectId(tipId) }, { $inc: { views: 1 } })
      .catch((err) => console.warn('Failed to increment view count:', err));

    return res.status(200).json({
      success: true,
      data: { tip },
      message: 'Tip retrieved successfully',
    });
  } catch (error) {
    console.error('Error fetching tip:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch tip',
    });
  }
}

// Update specific tip (admin only)
async function handleUpdateTip(req, res, db, tipId) {
  try {
    // Verify admin authentication
    const adminAuth = req.headers['x-admin-auth'];
    if (!adminAuth) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required',
      });
    }

    let adminData;
    try {
      adminData = JSON.parse(adminAuth);
    } catch (e) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin authentication',
      });
    }

    const {
      title,
      description,
      category,
      details,
      icon,
      priority,
      tags,
      isActive,
    } = req.body;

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
    if (priority !== undefined) updateData.priority = priority;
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
      adminEmail: adminData.email,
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

// Delete specific tip (admin only)
async function handleDeleteTip(req, res, db, tipId) {
  try {
    // Verify admin authentication
    const adminAuth = req.headers['x-admin-auth'];
    if (!adminAuth) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required',
      });
    }

    let adminData;
    try {
      adminData = JSON.parse(adminAuth);
    } catch (e) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin authentication',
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
          deletedBy: adminData.email,
        },
      }
    );

    // Log admin activity
    await db.collection('admin_activities').insertOne({
      adminEmail: adminData.email,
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

// Handle tip actions (like, unlike, etc.)
async function handleTipAction(req, res, db, tipId) {
  try {
    const { action } = req.body;

    if (!action) {
      return res.status(400).json({
        success: false,
        message: 'Action is required',
      });
    }

    switch (action) {
      case 'like':
        await db
          .collection('safety_tips')
          .updateOne({ _id: new ObjectId(tipId) }, { $inc: { likes: 1 } });
        break;

      case 'unlike':
        await db
          .collection('safety_tips')
          .updateOne({ _id: new ObjectId(tipId) }, { $inc: { likes: -1 } });
        break;

      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid action',
        });
    }

    return res.status(200).json({
      success: true,
      message: `Tip ${action}d successfully`,
    });
  } catch (error) {
    console.error('Error handling tip action:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process action',
    });
  }
}
