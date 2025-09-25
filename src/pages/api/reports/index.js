// STUDY NOTE: Fraud reports API endpoint
// Handles creating and retrieving fraud reports

import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { FRAUD_TYPES, GHANA_REGIONS } from '../../../models';
import jwt from 'jsonwebtoken';

const JWT_SECRET =
  process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

// STUDY NOTE: Helper function to verify JWT token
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
  try {
    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    if (req.method === 'POST') {
      // STUDY NOTE: Create new fraud report
      const {
        fraudType,
        title,
        description,
        incidentDate,
        region,
        city,
        location,
        amountLost,
        currency,
        fraudSpecificData,
        reporterName,
        reporterEmail,
        reporterPhone,
        evidence,
      } = req.body;

      // STUDY NOTE: Input validation
      const errors = [];

      if (!fraudType || !FRAUD_TYPES[fraudType]) {
        errors.push('Valid fraud type is required');
      }
      if (!title?.trim()) errors.push('Title is required');
      if (!description?.trim()) errors.push('Description is required');
      if (!region || !GHANA_REGIONS.includes(region)) {
        errors.push('Valid Ghana region is required');
      }

      // STUDY NOTE: Validate reporter information (required)
      if (!reporterName?.trim()) errors.push('Reporter name is required');
      if (!reporterEmail?.trim()) errors.push('Reporter email is required');
      if (!reporterPhone?.trim()) errors.push('Reporter phone is required');

      if (errors.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors,
        });
      }

      // STUDY NOTE: Check for authenticated user
      const user = verifyToken(req);
      let reporterId = null;

      if (user) {
        reporterId = new ObjectId(user.userId);
      }

      // STUDY NOTE: Create report document
      const newReport = {
        reporterId,
        reporterName: reporterName?.trim(),
        reporterEmail: reporterEmail?.trim(),
        reporterPhone: reporterPhone?.trim(),

        fraudType,
        title: title.trim(),
        description: description.trim(),
        incidentDate: incidentDate ? new Date(incidentDate) : new Date(),
        reportDate: new Date(),

        region,
        city: city?.trim() || null,
        location: location?.trim() || null,

        amountLost: amountLost ? parseFloat(amountLost) : 0,
        currency: currency || 'GHS',

        fraudSpecificData: fraudSpecificData || {},
        evidence: evidence || [], // Store evidence file information

        status: 'pending',
        priority: 'medium',
        assignedTo: null,
        investigationNotes: [],

        ipAddress:
          req.headers['x-forwarded-for'] || req.connection.remoteAddress,
        userAgent: req.headers['user-agent'],
        createdAt: new Date(),
        updatedAt: new Date(),
        verifiedAt: null,
        closedAt: null,
      };

      // STUDY NOTE: Insert report into database
      const result = await reportsCollection.insertOne(newReport);

      if (result.acknowledged) {
        return res.status(201).json({
          success: true,
          message: 'Fraud report submitted successfully',
          reportId: result.insertedId,
          report: {
            id: result.insertedId,
            fraudType: newReport.fraudType,
            title: newReport.title,
            status: newReport.status,
            reportDate: newReport.reportDate,
          },
        });
      } else {
        throw new Error('Failed to create report');
      }
    } else if (req.method === 'GET') {
      // STUDY NOTE: Get fraud reports with enhanced filtering
      const user = verifyToken(req);
      console.log('🔍 Reports API - Verified user:', user);
      console.log('🔍 Reports API - User role:', user?.role);
      console.log('🔍 Reports API - User ID:', user?.userId);

      const {
        status,
        fraudType,
        region,
        priority,
        assignedTo,
        sortBy = 'newest',
        limit = 50,
        skip = 0,
      } = req.query;

      // STUDY NOTE: Build query filters
      const query = {};

      if (status && status !== 'all') query.status = status;
      if (fraudType && fraudType !== 'all') query.fraudType = fraudType;
      if (region && region !== 'all') query.region = region;
      if (priority && priority !== 'all') query.priority = priority;

      // STUDY NOTE: Handle assignedTo filter for case assignment
      if (assignedTo === 'unassigned') {
        // Show only unassigned reports (null or undefined assignedTo)
        query.assignedTo = { $in: [null, undefined] };
      } else if (assignedTo && assignedTo !== 'all') {
        // Show reports assigned to specific investigator
        query.assignedTo = new ObjectId(assignedTo);
      }

      // STUDY NOTE: Build sort criteria
      let sortCriteria = { createdAt: -1 }; // Default to newest first

      switch (sortBy) {
        case 'oldest':
          sortCriteria = { createdAt: 1 };
          break;
        case 'amount':
          sortCriteria = { amountLost: -1 };
          break;
        case 'priority':
          sortCriteria = {
            priority: 1, // This will sort high -> medium -> low alphabetically
            createdAt: -1,
          };
          break;
        case 'newest':
        default:
          sortCriteria = { createdAt: -1 };
          break;
      }

      // STUDY NOTE: For non-admin users, only show their own reports
      console.log(
        '🔍 Reports API - Before filtering check. User role:',
        user?.role
      );
      console.log('🔍 Reports API - Is admin?', user?.role === 'admin');
      console.log(
        '🔍 Reports API - Is superadmin?',
        user?.role === 'superadmin'
      );
      console.log(
        '🔍 Reports API - Is investigator?',
        user?.role === 'investigator'
      );
      console.log(
        '🔍 Reports API - Will apply reporterId filter?',
        user &&
          user.role !== 'admin' &&
          user.role !== 'superadmin' &&
          user.role !== 'investigator'
      );

      if (
        user &&
        user.role !== 'admin' &&
        user.role !== 'superadmin' &&
        user.role !== 'investigator'
      ) {
        console.log(
          '🔍 Reports API - Applying reporterId filter for user:',
          user.userId
        );
        query.reporterId = new ObjectId(user.userId);
      } else {
        console.log(
          '🔍 Reports API - No reporterId filter applied (admin/superadmin/investigator access)'
        );
      }

      try {
        // STUDY NOTE: Get reports with enhanced sorting and pagination
        const reports = await reportsCollection
          .find(query)
          .sort(sortCriteria)
          .limit(parseInt(limit))
          .skip(parseInt(skip))
          .toArray();

        // STUDY NOTE: Get total count for pagination
        const totalCount = await reportsCollection.countDocuments(query);

        // STUDY NOTE: Remove sensitive information for non-admin users
        const sanitizedReports = reports.map((report) => {
          if (
            !user ||
            (user.role !== 'admin' && user.role !== 'investigator')
          ) {
            // Remove sensitive fields for regular users
            const {
              ipAddress,
              userAgent,
              investigationNotes,
              ...publicReport
            } = report;
            return publicReport;
          }
          return report;
        });

        return res.status(200).json({
          success: true,
          data: sanitizedReports,
          pagination: {
            total: totalCount,
            limit: parseInt(limit),
            skip: parseInt(skip),
            hasMore: parseInt(skip) + parseInt(limit) < totalCount,
          },
        });
      } catch (error) {
        console.error('Error fetching reports:', error);

        // Return empty array on error but still success for frontend handling
        return res.status(200).json({
          success: true,
          data: [],
          pagination: {
            total: 0,
            limit: parseInt(limit),
            skip: parseInt(skip),
            hasMore: false,
          },
        });
      }
    } else {
      return res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error) {
    console.error('Reports API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
