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
 
// @desc    Get single Dentist
// @route   GET /api/v1/roles/:roleId
// @access  Public
exports.getRole = async (req, res, next) => {
    let query;
    
    const area = AreaOfExpertiseList.find(item => item.area_id === req.params.id);
    const areaName = area ? area.area_name : "";

    const reqQuery = {...req.query, ...{area_of_expertise: areaName}};
    const removeFields = ['select','sort','page','limit'];
    removeFields.forEach(param => delete reqQuery[param]);

    let queryStr = JSON.stringify(reqQuery);

    // Create Operators [$gt, $gte, $lt, $lte]
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);
    query = Dentist.find(JSON.parse(queryStr));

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

    try {

        if (req.query.page || req.query.limit) {
            const page = parseInt(req.query.page, 10) || 1;
            const limit = parseInt(req.query.limit, 10) || 12;
            const startIndex = (page - 1) * limit;
            const endIndex = page*limit;
            const total = await Dentist.find( { area_of_expertise: areaName } ).countDocuments();
        
            query = query.skip(startIndex).limit(limit);
            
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
                totalPages: Math.ceil(total / limit),
                data: dentists
            });
        } else {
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
            message: error.message || `Some error occurred while retrieving dentist by role id: ${req.params.id}`
        });
    }
};
