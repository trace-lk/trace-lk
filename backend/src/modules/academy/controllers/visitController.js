'use strict';
const { escapeRegex } = require('../../../shared/securityUtils');
const mongoose = require('mongoose');
const VisitRequest = require('../models/VisitRequest.js');
const Notification = require('../models/Notification.js');
const { sendVisitRequestEmail } = require('../utils/emailService.js');
const { mockStore } = require('../config/mockStore.js');
const { parsePagination } = require('../../../shared/pagination.js');

const isDbConnected = () => mongoose.connection.readyState === 1;

const generateVisitRef = () => {
  const random = Math.floor(100 + Math.random() * 900);
  return `VIS-TRC-${random}`;
};

// @desc    Submit new industry visit request
const createVisitRequest = async (req, res, next) => {
  try {
    const {
      organizationName,
      organizationType,
      contactPerson,
      email,
      phone,
      numberOfParticipants,
      participantAgeGroup,
      preferredVisitDate,
      preferredTime,
      visitPurpose,
      areasOfInterest,
      additionalRequirements,
    } = req.body;

    if (
      !organizationName ||
      !organizationType ||
      !contactPerson ||
      !email ||
      !phone ||
      !numberOfParticipants ||
      !preferredVisitDate ||
      !preferredTime ||
      !visitPurpose
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required visit application fields.',
      });
    }

    const referenceNumber = generateVisitRef();
    const userId = req.user ? req.user.id || req.user._id : null;

    if (isDbConnected()) {
      const visitRequest = await VisitRequest.create({
        referenceNumber,
        userId,
        organizationName,
        organizationType,
        contactPerson,
        email: email.toLowerCase(),
        phone,
        numberOfParticipants: Number(numberOfParticipants),
        participantAgeGroup: participantAgeGroup || 'Undergraduates (19-24)',
        preferredVisitDate,
        preferredTime,
        visitPurpose,
        areasOfInterest: Array.isArray(areasOfInterest) ? areasOfInterest : [areasOfInterest],
        additionalRequirements: additionalRequirements || '',
        status: 'Pending',
      });

      sendVisitRequestEmail(visitRequest).catch(() => {});

      return res.status(201).json({
        success: true,
        message: `Your industry visit request has been successfully submitted! Reference Number: ${referenceNumber}`,
        data: visitRequest,
        referenceNumber,
      });
    }

    // In-memory fallback
    const newVisit = {
      _id: `mock_vis_${Date.now()}`,
      id: `mock_vis_${Date.now()}`,
      referenceNumber,
      userId,
      organizationName,
      organizationType,
      contactPerson,
      email: email.toLowerCase(),
      phone,
      numberOfParticipants: Number(numberOfParticipants),
      participantAgeGroup: participantAgeGroup || 'Undergraduates (19-24)',
      preferredVisitDate,
      preferredTime,
      visitPurpose,
      areasOfInterest: Array.isArray(areasOfInterest) ? areasOfInterest : [areasOfInterest],
      additionalRequirements: additionalRequirements || '',
      status: 'Pending',
      allocatedHost: 'TRACE Expert City Secretariat',
      createdAt: new Date(),
    };

    mockStore.visitRequests.unshift(newVisit);

    sendVisitRequestEmail(newVisit).catch(() => {});

    res.status(201).json({
      success: true,
      message: `Your industry visit request has been successfully submitted! Reference Number: ${referenceNumber}`,
      data: newVisit,
      referenceNumber,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's visit requests
const getMyVisitRequests = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { page, limit, skip } = parsePagination(req.query);

    if (isDbConnected()) {
      const requests = await VisitRequest.find({
        userId,
      })
        .select('-__v')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();
      return res.json({ success: true, count: requests.length, page, data: requests });
    }

    const list = mockStore.visitRequests.filter(
      (v) => String(v.userId) === String(userId)
    );

    res.json({ success: true, count: list.length, data: list });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all visit requests (admin)
const getAllVisitRequests = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const { page, limit, skip } = parsePagination(req.query);

    if (isDbConnected()) {
      const query = {};
      if (status) query.status = status;
      if (search) {
        const literal = escapeRegex(search, 150);
        query.$or = [
          { organizationName: { $regex: literal, $options: 'i' } },
          { contactPerson: { $regex: literal, $options: 'i' } },
          { referenceNumber: { $regex: literal, $options: 'i' } },
        ];
      }
      const [requests, total] = await Promise.all([
        VisitRequest.find(query).select('-__v').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        VisitRequest.countDocuments(query),
      ]);
      return res.json({
        success: true,
        count: requests.length,
        total,
        page,
        totalPages: Math.ceil(total / limit) || 1,
        data: requests,
      });
    }

    let list = [...mockStore.visitRequests];
    if (status) list = list.filter((r) => r.status === status);
    if (search) {
      const term = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.organizationName?.toLowerCase().includes(term) ||
          r.contactPerson?.toLowerCase().includes(term) ||
          r.referenceNumber?.toLowerCase().includes(term)
      );
    }

    res.json({ success: true, count: list.length, data: list });
  } catch (error) {
    next(error);
  }
};

// @desc    Update visit request status (admin)
const updateVisitStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, adminNotes, allocatedHost, preferredVisitDate, preferredTime } = req.body;

    if (isDbConnected()) {
      const visitRequest = await VisitRequest.findById(id);
      if (!visitRequest) {
        return res.status(404).json({ success: false, message: 'Visit request not found' });
      }
      if (status) visitRequest.status = status;
      if (adminNotes !== undefined) visitRequest.adminNotes = adminNotes;
      if (allocatedHost !== undefined) visitRequest.allocatedHost = allocatedHost;
      if (preferredVisitDate) visitRequest.preferredVisitDate = preferredVisitDate;
      if (preferredTime) visitRequest.preferredTime = preferredTime;
      await visitRequest.save();

      return res.json({ success: true, data: visitRequest, message: `Status updated to ${status}` });
    }

    const visit = mockStore.visitRequests.find((v) => v._id === id || v.id === id);
    if (!visit) {
      return res.status(404).json({ success: false, message: 'Visit request not found' });
    }

    if (status) visit.status = status;
    if (adminNotes !== undefined) visit.adminNotes = adminNotes;
    if (allocatedHost !== undefined) visit.allocatedHost = allocatedHost;
    if (preferredVisitDate) visit.preferredVisitDate = preferredVisitDate;
    if (preferredTime) visit.preferredTime = preferredTime;

    res.json({ success: true, data: visit, message: `Status updated to ${status}` });
  } catch (error) {
    next(error);
  }
};

module.exports = { createVisitRequest, getMyVisitRequests, getAllVisitRequests, updateVisitStatus };
