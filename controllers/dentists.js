const { Dentist } = require('../models/Dentist');
const Booking = require('../models/Booking');

// @desc    Get all dentists
// @route   GET /api/v1/dentists
// @access  Public
exports.getDentists = async (req, res, next) => {
    let query;

    const reqQuery = {...req.query};
    const removeFields = ['select','sort','page','limit'];
    removeFields.forEach(param => delete reqQuery[param]);

    console.log(reqQuery);

    let queryStr = JSON.stringify(reqQuery);

    // Create Operators [$gt, $gte, $lt, $lte]
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);
    query = Dentist.find(JSON.parse(queryStr)).populate('bookings');

    if (req.query.select) {
        const fields = req.query.select.split(',').join(' ');
        query = query.select(fields);
    }

    if (req.query.sort) {
        const sortBy = req.query.sort.split(',').join(' ');
        query = query.sort(sortBy);
    } else {
        query = query.sort('name');
    }

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page*limit;
    const total = await Dentist.countDocuments();

    query = query.skip(startIndex).limit(limit);

    try {
        const dentists = await query;

        // Pagination
        const pagination = {};

        if(endIndex < total) {
            pagination.next = {page: page + 1, limit};
        }
        
        if (startIndex > 0) {
            pagination.prev = {page: page - 1, limit};
        }

        res.status(200).json({
            success: true,
            count: dentists.length,
            pagination,
            data: dentists
        });
    } catch (error) {
        console.log(`All Dentists Retrieval Error: ${error.message}`);
        res.status(400).json({
            success: false,
            message: error.message || `Some error occurred while retrieving all dentists data from database`
        });
    }
 };
 
 // @desc    Get single Dentist
 // @route   GET /api/v1/dentists/:id
 // @access  Public
 exports.getDentist = async (req, res, next) => {
     try {
         const dentist = await Dentist.findById(req.params.id).populate('bookings');

         if (!dentist) {
             return res.status(404).json({
                success: false, 
                message: `Not found dentist with id: ${req.params.id}`
             });
         }

         res.status(200).json({
            success: true,
            data: dentist
         });
     } catch (error) {
        console.log(`Single Dentist Retrieval Error: ${error.message}`);
         res.status(400).json({
            success: false,
            message: error.message || `Some error occurred while retrieving dentist with id: ${req.params.id}`
         });
     }
 };

// @desc    Create new dentist
// @route   POST /api/v1/dentists
// @access  Private
exports.createDentist = async (req, res, next) => {
    try {
        const dentist = await Dentist.create(req.body);

        res.status(200).json({
            success: true,
            message: `Created new dentist with id: ${dentist.id}`,
            data: dentist
        });
    } catch (error) {
       console.log(`Dentist Creation Error: ${error.message}`);
        res.status(400).json({
           success: false,
           message: error.message || `Some error occurred while creating dentist with id: ${req.params.id}`
        });
    }
};

// @desc    Update single dentist
// @route   PUT /api/v1/dentists/:id
// @access  Private
exports.updateDentist = async (req, res, next) => {
    try {
        const dentist = await Dentist.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });

        if (!dentist) {
            return res.status(400).json({
                success: false,
                message: `Not found dentist with id: ${req.params.id}`
            });
        }

        res.status(200).json({
            success: true,
            message: `Updated a dentist by id: ${req.params.id}`,
            data: dentist
        });
    } catch (error) {
        console.log(`Dentist Update Error: ${error.message}`);
        res.status(400).json({
            success: false,
            message: error.message || `Some error occurred while updating dentist with id: ${req.params.id}`
        });
    }
};

// @desc    Delete single dentist
// @route   DELETE /api/v1/dentists/:id
// @access  Private
exports.deleteDentist = async (req, res, next) => {
    try {
        const dentist = await Dentist.findById(req.params.id);

        if (!dentist) {
            return res.status(400).json({
                success: false,
                message: `Not found dentist with id: ${req.params.id}`
            });
        }

        await Booking.deleteMany({dentist: req.params.id});
        await Dentist.deleteOne({_id: req.params.id});

        res.status(200).json({
            success: true,
            message: `Deleted a dentist by id: ${req.params.id}`,
            data: {}
        });
    } catch (error) {
        console.log(`Dentist Delete Error: ${error.message}`);
        res.status(400).json({
            success: false,
            message: error.message || `Some error occurred while deleting dentist with id: ${req.params.id}`
        });
    }
};
