const express = require('express');
const {
  getProposalsDataset,
  queryProposals,
} = require('../services/sheetsService');

const { protect, authorize } = require('../../../shared/middleware/authMiddleware');
const router = express.Router();

router.get('/health', async (_req, res, next) => {
  try {
    const dataset = await getProposalsDataset();
    res.json({
      status: 'ok',
      totalRecords: dataset.records.length,
      source: dataset.sourceInfo,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/filters', async (req, res, next) => {
  try {
    const dataset = await getProposalsDataset();
    res.json({
      ...dataset.filtersMeta,
      source: dataset.sourceInfo,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/researchers', async (req, res, next) => {
  try {
    const { cohort } = req.query;
    if (
      cohort !== undefined &&
      String(cohort).trim() !== '' &&
      String(cohort).trim().toLowerCase() !== 'all' &&
      !['2025', '2026'].includes(String(cohort).trim())
    ) {
      return res.status(400).json({
        error: 'Invalid cohort parameter. Expected "2025", "2026", or "all".',
      });
    }

    const dataset = await getProposalsDataset();
    const result = queryProposals(dataset.records, req.query);

    return res.json({
      ...result,
      source: dataset.sourceInfo,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/cache/refresh', protect, authorize('admin', 'super_admin'), async (_req, res, next) => {
  try {
    const dataset = await getProposalsDataset({ forceRefresh: true });
    res.json({
      message: 'Dataset cache refreshed successfully.',
      totalRecords: dataset.records.length,
      source: dataset.sourceInfo,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

