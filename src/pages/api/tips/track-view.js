import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const { db } = await connectToDatabase();
    const { page, tipId } = req.body;

    if (page === 'tips') {
      // Increment view count for all tips when someone visits the tips page
      await db
        .collection('safety_tips')
        .updateMany({ isActive: true }, { $inc: { views: 1 } });

      return res.status(200).json({
        success: true,
        message: 'Page view tracked successfully',
      });
    } else if (page === 'tip_share' && tipId) {
      // Track individual tip sharing
      const filter = ObjectId.isValid(tipId)
        ? { _id: new ObjectId(tipId) }
        : { id: tipId }; // For static tips

      await db.collection('safety_tips').updateOne(filter, {
        $inc: {
          views: 1,
          shares: 1,
        },
      });

      // Log the share activity
      await db.collection('tip_shares').insertOne({
        tipId: tipId,
        sharedAt: new Date(),
        userAgent: req.headers['user-agent'],
        ip: req.headers['x-forwarded-for'] || req.connection.remoteAddress,
      });

      return res.status(200).json({
        success: true,
        message: 'Tip share tracked successfully',
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid tracking request',
      });
    }
  } catch (error) {
    console.error('Error tracking view:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to track view',
    });
  }
}
