const Booking = require('../models/Booking');
const { Dentist } = require('../models/Dentist');

// @desc    Get all bookings
// @route   GET /api/v1/bookings
// @access  Public
exports.getBookings = async (req, res, next) => {
    let query;
    const reqQuery = {...req.query};
    const removeFields = ['select', 'sort', 'page', 'limit'];

    removeFields.forEach(param => delete reqQuery[param]);
    console.log(reqQuery);
    
    let queryStr = JSON.stringify(reqQuery);
    queryStr = queryStr.replace(/\b(gt|gte|lte|lt|in)\b/g, match => `$${match}`);
    query = Booking.find(JSON.parse(queryStr));

    if (req.user.role === 'admin') {
        if (req.params.dentistId) {
            query = query.find({dentist: req.params.dentistId}).populate([
                {
                    path: 'dentist',
                    select: 'name year_of_experience area_of_expertise'
                },
                {
                    path: 'user',
                    select: 'name email tel'
                }
            ]);
        } else {
            query = query.populate([
                {
                    path: 'dentist',
                    select: 'name year_of_experience area_of_expertise'
                },
                {
                    path: 'user',
                    select: 'name email tel'
                }
            ]);
        }
    } else {
        query = query.find({user: req.user.id}).populate([
            {
                path: 'dentist',
                select: 'name year_of_experience area_of_expertise'
            },
            {
                path: 'user',
                select: 'name email tel'
            }
        ]);
    }

    if (req.query.select) {
        const fields = req.query.select.split(',').join(' ');
        query = query.select(fields);
    }

    if (req.query.sort) {
        const sortBy = req.query.sort.split(',').join(' ');
        query = query.sort(sortBy);
    } else {
        query = query.sort('booking_date');
    }

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await Booking.countDocuments();
    query = query.skip(startIndex).limit(limit);

    try {
        const bookings = await query;

        const pagination = {};
        if (endIndex < total) {
            pagination.
            next = {page: page + 1, limit}
        }
        if (startIndex > 0) {
            pagination.prev = {page: page-1, limit}
        }

        res.status(200).json({
            success: true,
            numbers_of_booking: bookings.length,
            pagination,
            data: bookings
        });
    } catch (error) {
        console.error(`All Bookings Retrieval Error: ${error.message}`);
        res.status(500).json({
            success: false,
            message: error.message || `Some error occurred while retrieving all bookings data from database`
        });
    }
};

//@desc     Get single booking
//@route    GET /api/v1/bookings/:id
//@access   Public
exports.getBooking = async (req, res, next) => {
    try{
        const booking = await Booking.findById(req.params.id).populate([
            {
                path: 'dentist',
                select: 'name year_of_experience area_of_expertise'
            },
            {
                path: 'user',
                select: 'name email tel'
            }
        ]);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: `Not found booking with id: ${req.params.id}`
            });
        }

        res.status(200).json({
            success: true,
            data: booking
        });
    } catch (error) {
        console.error(`Single Booking Retrieval Error: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: error.message || `Some error occurred while retrieving booking with id: ${req.params.id}`
        });
    }
};

//@desc     Create new booking
//@route    POST /api/v1/dentists/:DentistId/bookings
//@access   Private
exports.addBooking = async (req, res, next) => {
    try {
        req.body.dentist = req.params.dentistId;

        const dentist = await Dentist.findById(req.params.dentistId);

        if (!dentist) {
            return res.status(404).json({
                success: false,
                message: `No dentist with the id of ${req.params.dentistId}`
            });
        }

        // Add user Id to req.body
        if (req.user.role !== 'admin') {
            req.body.user = req.user.id;
        }

        // Check for existed booking
        const existedBooking = await Booking.find({user: req.user.id, booking_status: 'booked'});

        // If the user is not an admin, they can only create one booking.
        if (existedBooking.length >= 1 && req.user.role !== 'admin') {
            return res.status(400).json({
                success: false, 
                message: `The user with id: ${req.user.id} has already made a booking`
            });
        }

        const booking = await Booking.create(req.body);

        res.status(200).json({
            success: true,
            data: booking
        });
    } catch (error) {
        console.error(`Booking Creation Error: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: error.message || `Some error occurred while creating booking`
        });
    }
}

//@desc     Update single booking
//@route    PUT /api/v1/bookings/:id
//@access   Private
exports.updateBooking = async(req, res, next) => {
    try {
        let booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                succes: false,
                message: `No booking with the id of ${req.params.id}`
            });
        }

        // Make sure user is the booking owner
        if (booking.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(401).json({
                success: false,
                message: `User ${req.user.id} is not authorized to update this booking`
            });
        }

        booking = await Booking.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        }).populate([
            {
                path: 'dentist',
                select: 'name year_of_experience area_of_expertise'
            },
            {
                path: 'user',
                select: 'name email tel'
            }
        ]);

        res.status(200).json({
            success: true,
            data: booking
        });
    } catch (error) {
        console.log(`Booking Update Error: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: error.message || `Some error occurred while updating booking with id: ${req.params.id}`
        });
    }
};

//@desc     Update booking status
//@route    PUT /api/v1/bookings/:id/[status: [canceled, completed]]
//@access   Private
const updateBookingStatus = async(req, res, next, status) => {
    try {
        req.body.booking_status = status;
        await this.updateBooking(req, res, next);
    } catch (error) {
        next(error);
    }
}

//@desc     Update booking to canceled
//@route    PUT /api/v1/bookings/:id/canceled
//@access   Private
exports.canceledBooking = async(req, res, next) => {
    await updateBookingStatus(req, res, next, 'canceled');
};

//@desc     Update booking to completed
//@route    PUT /api/v1/bookings/:id/completed
//@access   Private
exports.completedBooking = async(req, res, next) => {
    await updateBookingStatus(req, res, next, 'completed');
};

//@desc     Delete single booking
//@route    DELETE /api/v1/bookings/:id
//@access   Private
exports.deleteBooking = async(req, res, next) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) { 
            return res.status(404).json({
                success: false,
                message: `No booking with the id of ${req.params.id}` 
            });
        }

        // Make sure user is the booking owner
        if (booking.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(401).json({
                success: false,
                message: `User ${req.user.id} is not authorized to delete this booking`
            });
        }

        await booking.deleteOne();

        res.status(200).json({
            success: true,
            data: {}
        });
    } catch (error) {
        console.log(`Booking Delete Error: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: error.message || `Some error occurred while deleting booking with id: ${req.params.id}`
        });
    }
};
