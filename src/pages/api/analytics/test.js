// Test analytics endpoint with static data
export default async function handler(req, res) {
  console.log('🧪 TEST Analytics API called');

  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed',
    });
  }

  const testData = {
    period: '2025',
    region: 'all',
    overview: {
      totalReports: 16,
      pendingReports: 12,
      verifiedReports: 4,
      rejectedReports: 0,
      totalLoss: 50000,
      avgLoss: 3125,
      changeFromPrevious: {
        reports: 25,
        loss: 15,
      },
    },
    fraudByCategory: [
      { name: 'Mobile Money Fraud', count: 8, percentage: '50.0' },
      { name: 'Online Shopping Scam', count: 4, percentage: '25.0' },
      { name: 'Banking Fraud', count: 2, percentage: '12.5' },
      { name: 'Romance Scam', count: 2, percentage: '12.5' },
    ],
    fraudByRegion: [
      { region: 'Greater Accra', count: 10, percentage: '62.5' },
      { region: 'Ashanti', count: 4, percentage: '25.0' },
      { region: 'Western', count: 2, percentage: '12.5' },
    ],
    reportsOverTime: [
      { period: '2025-01', count: 5 },
      { period: '2025-02', count: 7 },
      { period: '2025-03', count: 4 },
    ],
    recentActivity: [
      {
        id: '1',
        type: 'Mobile Money Fraud',
        region: 'Greater Accra',
        date: new Date().toISOString(),
        status: 'pending',
      },
    ],
    metadata: {
      availableYears: [2025, 2024, 2023],
      availableRegions: ['Greater Accra', 'Ashanti', 'Western'],
      lastUpdated: new Date().toISOString(),
      totalRecords: 16,
    },
  };

  console.log('✅ Returning test data');

  return res.status(200).json({
    success: true,
    data: testData,
  });
}
