const express = require('express');
const {getBookings, getBooking, addBooking, updateBooking, canceledBooking, completedBooking, deleteBooking} = require('../controllers/bookings');
const {protect, authorize} = require('../middleware/auth');

const router = express.Router({mergeParams: true});

router.route('/')
    .get(protect, getBookings)
    .post(protect, authorize('admin', 'user'), addBooking);

router.route('/:id')
    .get(protect, getBooking)
    .put(protect, authorize('admin', 'user'), updateBooking)
    .delete(protect, authorize('admin', 'user'), deleteBooking);

router.route('/:id/canceled')
    .put(protect, authorize('admin', 'user'), canceledBooking);

router.route('/:id/completed')
    .put(protect, authorize('admin'), completedBooking);

module.exports = router;
