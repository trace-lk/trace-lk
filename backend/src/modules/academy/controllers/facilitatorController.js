'use strict';
const mongoose = require('mongoose');
const Facilitator = require('../models/Facilitator.js');
const { mockStore } = require('../config/mockStore.js');
const { connectDB } = require('../config/db.js');

const isDbConnected = () => mongoose.connection.readyState === 1;

const parseList = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const normalizePayload = (raw = {}, { isUpdate = false } = {}) => {
  const payload = {};

  if (!isUpdate || raw.name !== undefined) {
    payload.name = String(raw.name || '').trim();
  }
  if (!isUpdate || raw.designation !== undefined) {
    payload.designation = String(raw.designation || '').trim();
  }
  if (!isUpdate || raw.category !== undefined) {
    payload.category = String(raw.category || 'Business & Incubation').trim() || 'Business & Incubation';
  }
  if (!isUpdate || raw.bio !== undefined) {
    payload.bio = String(raw.bio || '').trim();
  }
  if (!isUpdate || raw.avatar !== undefined) {
    payload.avatar = String(raw.avatar || '').trim();
  }
  if (!isUpdate || raw.expertise !== undefined) {
    payload.expertise = parseList(raw.expertise);
  }
  if (!isUpdate || raw.sessionsBadge !== undefined) {
    payload.sessionsBadge = String(raw.sessionsBadge || '').trim();
  }
  if (!isUpdate || raw.recentSession !== undefined) {
    payload.recentSession = String(raw.recentSession || '').trim();
  }
  if (!isUpdate || raw.linkedinUrl !== undefined) {
    payload.linkedinUrl = String(raw.linkedinUrl || '').trim();
  }
  if (!isUpdate || raw.verified !== undefined) {
    payload.verified = raw.verified === undefined ? true : Boolean(raw.verified);
  }
  if (raw.order !== undefined && raw.order !== '') {
    const parsedOrder = Number(raw.order);
    if (!Number.isNaN(parsedOrder)) {
      payload.order = parsedOrder;
    }
  } else if (!isUpdate) {
    payload.order = 0;
  }

  return payload;
};

// @desc    Get all facilitators
const getFacilitators = async (req, res, next) => {
  try {
    const { category } = req.query;

    if (!isDbConnected()) {
      await connectDB();
    }

    if (isDbConnected()) {
      const filter = {};
      if (category && category !== 'all') {
        filter.category = category;
      }

      const facilitators = await Facilitator.find(filter)
        .select('-__v')
        .sort({ order: 1, createdAt: -1 })
        .lean();

      if (!req.headers.authorization && !req.query._t) {
        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      }
      return res.json({ success: true, count: facilitators.length, data: facilitators });
    }

    let list = [...(mockStore.facilitators || [])];
    if (category && category !== 'all') {
      list = list.filter((f) => f.category === category);
    }
    return res.json({ success: true, count: list.length, data: list });
  } catch (error) {
    next(error);
  }
};

// @desc    Create facilitator (admin)
const createFacilitator = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      await connectDB();
    }

    const data = normalizePayload(req.body, { isUpdate: false });
    if (!data.name) {
      return res.status(400).json({ success: false, message: 'Facilitator name is required' });
    }

    if (isDbConnected()) {
      const created = await Facilitator.create(data);
      return res.status(201).json({
        success: true,
        data: created,
        message: 'Facilitator added successfully',
      });
    }

    const createdMock = {
      _id: `mock_fac_${Date.now()}`,
      id: `mock_fac_${Date.now()}`,
      ...data,
      createdAt: new Date(),
    };
    mockStore.facilitators = [createdMock, ...(mockStore.facilitators || [])];

    return res.status(201).json({
      success: true,
      data: createdMock,
      message: 'Facilitator added successfully',
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ success: false, message: "Invalid facilitator details." });
    }
    next(error);
  }
};

// @desc    Update facilitator (admin)
const updateFacilitator = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      await connectDB();
    }

    const { id } = req.params;
    const updateData = normalizePayload(req.body, { isUpdate: true });

    if (updateData.name !== undefined && !updateData.name) {
      return res.status(400).json({ success: false, message: 'Facilitator name cannot be empty' });
    }

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ success: false, message: 'Invalid facilitator ID' });
      }
      const updated = await Facilitator.findByIdAndUpdate(id, updateData, {
        returnDocument: 'after',
        runValidators: true,
      });
      if (!updated) {
        return res.status(404).json({ success: false, message: 'Facilitator not found' });
      }
      return res.json({ success: true, data: updated, message: 'Facilitator updated successfully' });
    }

    const list = mockStore.facilitators || [];
    const idx = list.findIndex((f) => f._id === id || f.id === id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Facilitator not found' });
    }
    list[idx] = { ...list[idx], ...updateData };
    return res.json({ success: true, data: list[idx], message: 'Facilitator updated successfully' });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ success: false, message: "Invalid facilitator details." });
    }
    next(error);
  }
};

// @desc    Delete facilitator (admin)
const deleteFacilitator = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      await connectDB();
    }

    const { id } = req.params;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ success: false, message: 'Invalid facilitator ID' });
      }
      const deleted = await Facilitator.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Facilitator not found' });
      }
      return res.json({ success: true, message: 'Facilitator removed successfully' });
    }

    mockStore.facilitators = (mockStore.facilitators || []).filter(
      (f) => f._id !== id && f.id !== id
    );
    return res.json({ success: true, message: 'Facilitator removed successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getFacilitators, createFacilitator, updateFacilitator, deleteFacilitator };
