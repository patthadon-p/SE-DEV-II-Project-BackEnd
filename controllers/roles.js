const { AreaOfExpertiseList, Dentist } = require('../models/Dentist');

// @desc    Get all exsisted roles
// @route   GET /api/v1/roles
// @access  Public
exports.getRoles = async (req, res, next) => {
    try {
        const dentists = await Dentist.find({}, { area_of_expertise: 1, _id: 0 });

        // Get all unique area_of_expertise from dentists
        const existingAreas = new Set(dentists.map(dentist => dentist.area_of_expertise));

        // Create result array with area_existence flag
        const result = AreaOfExpertiseList.map(area => ({
            area_id: AreaOfExpertiseList.find(item => item.area_name === area.area_name).area_id,
            area_name: area.area_name,
            area_existence: existingAreas.has(area.area_name)
        }));

        res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        console.log(`All Roles Retrieval Error: ${error.message}`);
        res.status(400).json({
            success: false,
            message: error.message || `Some error occurred while retrieving all dentists' role data from database`
        });
    }
 };
 
// @desc    Get Dentists by Role with Search and Pagination
// @route   GET /api/v1/roles/:roleId
// @access  Public
exports.getRole = async (req, res, next) => {
    let query;
    
    // Find the area name based on the roleId
    const area = AreaOfExpertiseList.find(item => item.area_id === req.params.id);
    const areaName = area ? area.area_name : "";

    // Extract query params and add area_of_expertise filter
    const reqQuery = { ...req.query, area_of_expertise: areaName };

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

        total = await Dentist.find({ area_of_expertise: areaName, name: queryObj.name }).countDocuments();
    } else {
        total = await Dentist.find({ area_of_expertise: areaName }).countDocuments();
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
            message: error.message || `Some error occurred while retrieving dentists for role id: ${req.params.id}`
        });
    }
};

