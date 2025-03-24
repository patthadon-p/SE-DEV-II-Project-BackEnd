const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    },
    dentist: {
        type: mongoose.Schema.ObjectId,
        ref: 'Dentist',
        required: true
    },
    booking_date: {
        type: Date,
        required: true
    },
    booking_status: {
        type: String,
        enum: ['booked', 'canceled', 'completed'],
        required: true,
        default: 'booked'
    }
});

module.exports = mongoose.model('Booking', BookingSchema);
