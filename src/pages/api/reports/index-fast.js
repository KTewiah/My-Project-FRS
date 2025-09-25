// Fast reports endpoint for testing - uses in-memory storage
let reports = [];

// Export reports array for data viewing
export { reports };

export default async function handler(req, res) {
  console.log('Fast reports request received');
  console.log('Method:', req.method);
  console.log('Body keys:', Object.keys(req.body || {}));

  if (req.method === 'POST') {
    try {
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
        isAnonymous,
      } = req.body;

      console.log('Report data received:', {
        fraudType,
        title,
        description,
        incidentDate,
        region,
        reporterName,
        reporterPhone,
        amountLost,
        currency,
      });

      // Basic validation
      const errors = [];

      if (!fraudType?.trim()) errors.push('Fraud type is required');
      if (!description?.trim()) errors.push('Description is required');
      if (!incidentDate) errors.push('Incident date is required');
      if (!region?.trim()) errors.push('Region is required');
      if (!reporterName?.trim()) errors.push('Reporter name is required');
      if (!reporterPhone?.trim()) errors.push('Reporter phone is required');

      if (errors.length > 0) {
        console.log('Validation errors:', errors);
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors,
        });
      }

      // Create report object
      const newReport = {
        id: Date.now().toString(),
        fraudType,
        title: title || `${fraudType} Report`,
        description,
        incidentDate,
        reportDate: new Date().toISOString(),
        region,
        city: city || '',
        location: location || region,
        amountLost: amountLost ? parseFloat(amountLost) : 0,
        currency: currency || 'GHS',
        fraudSpecificData: fraudSpecificData || {},
        reporterName,
        reporterEmail: reporterEmail || '',
        reporterPhone,
        isAnonymous: isAnonymous || false,
        status: 'submitted',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Store report in memory
      reports.push(newReport);

      console.log('Report submitted successfully:', newReport.id);
      console.log('Total reports stored:', reports.length);

      return res.status(201).json({
        success: true,
        message: 'Fraud report submitted successfully',
        report: {
          id: newReport.id,
          fraudType: newReport.fraudType,
          title: newReport.title,
          status: newReport.status,
          reportDate: newReport.reportDate,
        },
      });
    } catch (error) {
      console.error('Report submission error:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error. Please try again later.',
      });
    }
  } else if (req.method === 'GET') {
    // Return all reports for admin/testing
    console.log('Retrieving reports, total count:', reports.length);

    return res.status(200).json({
      success: true,
      reports: reports.map((report) => ({
        id: report.id,
        fraudType: report.fraudType,
        title: report.title,
        region: report.region,
        amountLost: report.amountLost,
        currency: report.currency,
        status: report.status,
        reportDate: report.reportDate,
        reporterName: report.isAnonymous ? 'Anonymous' : report.reporterName,
      })),
      total: reports.length,
    });
  } else {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed',
    });
  }
}
