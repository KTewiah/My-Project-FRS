// STUDY NOTE: Investigator Search API
// Provides advanced search functionality for investigators

import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { getUserFromRequest } from '../../../lib/auth';

// Helper function to verify investigator access
const verifyInvestigatorAccess = (req) => {
  const user = getUserFromRequest(req);
  if (user && user.role === 'investigator') {
    return user;
  }
  return null;
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use GET.',
    });
  }

  try {
    // Verify investigator authentication
    const investigator = verifyInvestigatorAccess(req);
    if (!investigator) {
      return res.status(401).json({
        success: false,
        message: 'Investigator authentication required',
      });
    }

    const {
      query = '',
      fraudType = 'all',
      region = 'all',
      dateFrom = '',
      dateTo = '',
      status = 'all',
      priority = 'all',
      evidenceType = 'all',
      amountRange = 'all',
      limit = 50,
    } = req.query;

    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    // Base filter - only reports assigned to this investigator
    const filter = {
      assignedTo: new ObjectId(investigator.userId),
    };

    // Text search across multiple fields
    if (query && query.trim()) {
      filter.$or = [
        { reportNumber: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { fraudType: { $regex: query, $options: 'i' } },
        { firstName: { $regex: query, $options: 'i' } },
        { lastName: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { phoneNumber: { $regex: query, $options: 'i' } },
        { region: { $regex: query, $options: 'i' } },
        { city: { $regex: query, $options: 'i' } },
        // Search in fraud type details
        { 'fraudTypeDetails.platformName': { $regex: query, $options: 'i' } },
        { 'fraudTypeDetails.jobTitle': { $regex: query, $options: 'i' } },
        { 'fraudTypeDetails.companyName': { $regex: query, $options: 'i' } },
        { 'fraudTypeDetails.websiteUrl': { $regex: query, $options: 'i' } },
        {
          'fraudTypeDetails.socialMediaPlatform': {
            $regex: query,
            $options: 'i',
          },
        },
        { 'fraudTypeDetails.bankName': { $regex: query, $options: 'i' } },
        {
          'fraudTypeDetails.mobileMoneyProvider': {
            $regex: query,
            $options: 'i',
          },
        },
      ];
    }

    // Fraud type filter
    if (fraudType !== 'all') {
      filter.fraudType = fraudType;
    }

    // Region filter
    if (region !== 'all') {
      filter.region = region;
    }

    // Date range filter
    if (dateFrom || dateTo) {
      filter.incidentDate = {};
      if (dateFrom) {
        filter.incidentDate.$gte = new Date(dateFrom);
      }
      if (dateTo) {
        // Add one day to include the full end date
        const endDate = new Date(dateTo);
        endDate.setDate(endDate.getDate() + 1);
        filter.incidentDate.$lt = endDate;
      }
    }

    // Status filter
    if (status !== 'all') {
      filter.status = status;
    }

    // Priority filter
    if (priority !== 'all') {
      filter.priority = priority;
    }

    // Evidence type filter
    if (evidenceType !== 'all') {
      switch (evidenceType) {
        case 'with_evidence':
          filter.evidence = { $exists: true, $not: { $size: 0 } };
          break;
        case 'images':
          filter['evidence.mimeType'] = { $regex: '^image/', $options: 'i' };
          break;
        case 'documents':
          filter['evidence.mimeType'] = {
            $in: [
              'application/pdf',
              'application/msword',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            ],
          };
          break;
        case 'audio':
          filter['evidence.mimeType'] = { $regex: '^audio/', $options: 'i' };
          break;
        case 'no_evidence':
          filter.$or = [
            { evidence: { $exists: false } },
            { evidence: { $size: 0 } },
          ];
          break;
      }
    }

    // Amount range filter (if amount fields exist in fraud type details)
    if (amountRange !== 'all') {
      let minAmount = 0;
      let maxAmount = Number.MAX_SAFE_INTEGER;

      switch (amountRange) {
        case '0-100':
          maxAmount = 100;
          break;
        case '100-500':
          minAmount = 100;
          maxAmount = 500;
          break;
        case '500-1000':
          minAmount = 500;
          maxAmount = 1000;
          break;
        case '1000-5000':
          minAmount = 1000;
          maxAmount = 5000;
          break;
        case '5000-10000':
          minAmount = 5000;
          maxAmount = 10000;
          break;
        case '10000+':
          minAmount = 10000;
          break;
      }

      // Check various amount fields that might exist
      filter.$or = [
        { 'fraudTypeDetails.amountLost': { $gte: minAmount, $lte: maxAmount } },
        {
          'fraudTypeDetails.transactionAmount': {
            $gte: minAmount,
            $lte: maxAmount,
          },
        },
        { 'fraudTypeDetails.loanAmount': { $gte: minAmount, $lte: maxAmount } },
        {
          'fraudTypeDetails.investmentAmount': {
            $gte: minAmount,
            $lte: maxAmount,
          },
        },
        {
          'fraudTypeDetails.prizeAmount': { $gte: minAmount, $lte: maxAmount },
        },
      ];
    }

    // Execute search
    const results = await reportsCollection
      .find(filter)
      .sort({ assignedAt: -1, createdAt: -1 })
      .limit(parseInt(limit))
      .toArray();

    // Get search statistics
    const totalResults = await reportsCollection.countDocuments(filter);

    // Group results by fraud type for summary
    const fraudTypeSummary = results.reduce((summary, report) => {
      const type = report.fraudType || 'unknown';
      if (!summary[type]) {
        summary[type] = 0;
      }
      summary[type]++;
      return summary;
    }, {});

    // Group results by status for summary
    const statusSummary = results.reduce((summary, report) => {
      const status = report.status || 'unknown';
      if (!summary[status]) {
        summary[status] = 0;
      }
      summary[status]++;
      return summary;
    }, {});

    return res.status(200).json({
      success: true,
      data: results,
      totalResults,
      summary: {
        fraudTypes: fraudTypeSummary,
        statuses: statusSummary,
        searchCriteria: {
          query,
          fraudType,
          region,
          dateFrom,
          dateTo,
          status,
          priority,
          evidenceType,
          amountRange,
        },
      },
    });
  } catch (error) {
    console.error('Investigator search API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
