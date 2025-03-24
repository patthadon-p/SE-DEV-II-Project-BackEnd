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
    try {
        const area = AreaOfExpertiseList.find(item => item.area_id === req.params.id);
        const areaName = area ? area.area_name : "";
        const dentist = await Dentist.find({area_of_expertise: areaName});

        if (!dentist) {
            return res.status(404).json({
                success: false, 
                message: `Not found dentist with role id: ${req.params.id}`
            });
        }

        res.status(200).json({
            success: true,
            data: dentist
        });
    } catch (error) {
    console.log(`Role Retrieval Error: ${error.message}`);
        res.status(400).json({
            success: false,
            message: error.message || `Some error occurred while retrieving dentist by role id: ${req.params.id}`
        });
    }
};
