const { Dentist } = require('../models/Dentist');
const Booking = require('../models/Booking');

// @desc    Get all dentists
// @route   GET /api/v1/dentists
// @access  Public
exports.getDentists = async (req, res, next) => {
    let query;

    // Extract query params and add area_of_expertise filter
    const reqQuery = { ...req.query };

    // Remove unwanted query parameters
    const removeFields = ['select', 'sort', 'page', 'limit', 'search'];
    removeFields.forEach(param => delete reqQuery[param]);

    // Convert query object to a string for regex replacement
    let queryStr = JSON.stringify(reqQuery);
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);

    // Convert back to an object
    let queryObj = JSON.parse(queryStr);

    let total;

    // Apply search filter if a search query is provided
    if (req.query.search) {
        queryObj.name = { $regex: req.query.search, $options: "i" }; // Case-insensitive search
        console.log(queryObj.name);
    }

    if (req.query.category) {
        const categories = req.query.category.split(",");
        queryObj.area_of_expertise = { $in: categories }; // Case-insensitive search
        console.log(queryObj.area_of_expertise)
    }

    // Apply search filter if a search query is provided
    if (req.query.search && req.query.category) {
        total = await Dentist.find({ name: queryObj.name, area_of_expertise: queryObj.area_of_expertise }).countDocuments();
    } else if (req.query.search) {
        total = await Dentist.find({ name: queryObj.name }).countDocuments();
    } else if (req.query.category) {
        total = await Dentist.find({ area_of_expertise: queryObj.area_of_expertise }).countDocuments();
    } else {
        total = await Dentist.countDocuments();
    }

    query = Dentist.find(queryObj);

    // Select specific fields if requested
    if (req.query.select) {
        const fields = req.query.select.split(',').join(' ');
        query = query.select(fields);
    }

    // Sorting logic
    if (req.query.sort) {
        const sortBy = req.query.sort.split(',').join(' ');
        query = query.sort(sortBy);
    } else {
        query = query.sort('name');
    }

    try {
        // Handle pagination if page or limit is provided
        if (req.query.page || req.query.limit) {
            const page = parseInt(req.query.page, 10) || 1;
            const limit = parseInt(req.query.limit, 10) || 12;
            const startIndex = (page - 1) * limit;
            const endIndex = page * limit;
        
            query = query.skip(startIndex).limit(limit).exec();
            
            const dentists = await query;
        
            // Pagination response
            const pagination = {};
        
            if (endIndex < total) {
                pagination.next = { page: page + 1, limit };
            }
            
            if (startIndex > 0) {
                pagination.prev = { page: page - 1, limit };
            }
        
            res.status(200).json({
                success: true,
                count: dentists.length,
                pagination,
                total: total,
                totalPages: Math.ceil(total / limit),
                data: dentists
            });
        } else {
            // If no pagination, return all results
            const dentists = await query;

            res.status(200).json({
                success: true,
                data: dentists
            });
        }

    } catch (error) {
        console.log(`Role Retrieval Error: ${error.message}`);
        res.status(400).json({
            success: false,
            message: error.message || `Some error occurred while retrieving dentists`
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
