const mongoose = require('mongoose');

const AreaOfExpertiseList = [
    {area_name: "Orthodontics", area_id: "orthodontics"}, 
    {area_name: "Prosthodontics", area_id: "prosthodontics"}, 
    {area_name: "Root canal treatment", area_id: "root_canal_treatment"}, 
    {area_name: "Crown", area_id: "crown"}, 
    {area_name: "Dentistry", area_id: "dentistry"}, 
    {area_name: "Endodontics", area_id: "endodontics"},
    {area_name: "Dental extraction", area_id: "dental_extraction"}, 
    {area_name: "Pediatric dentistry", area_id: "pediatric_dentistry"}, 
    {area_name: "Restorative dentistry", area_id: "restorative_dentistry"}, 
    {area_name: "Veneer", area_id: "veneer"}, 
    {area_name: "X-ray", area_id: "x_ray"}, 
    {area_name: "Conscious sedation", area_id: "conscious_sedation"},
    {area_name: "Dental implant", area_id: "dental_implant"}, 
    {area_name: "Dental restoration", area_id: "dental_restoration"}, 
    {area_name: "Fluoride treatment", area_id: "fluoride_treatment"}, 
    {area_name: "Oral surgery", area_id: "oral_surgery"}, 
    {area_name: "Periodontics", area_id: "periodontics"}
];

const DentistSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please add a name'],
        trim: true,
        maxlength: [100, 'Name cannot be more than 100 characters']
    },
    area_of_expertise: {
        type: String,
        enum: AreaOfExpertiseList.map(item => item.area_name),
        required: [true, 'Please add a area of expertise']
    },
    year_of_experience: {
        type: Number,
        required: [true, 'Please add a number of years of experience'],
        min: [0, 'The number of years of experience should be at least 0']
    },
    clinic_branch: {
        type: String,
        required: [true, 'Please add a clinic branch'],
        default: "DekPun Clinic"
    }
}, {
    toJSON: {virtuals: true},
    toObject: {virtuals: true}
});

// Reverse populate with virtuals
DentistSchema.virtual('bookings', {
    ref: 'Booking',
    localField: '_id',
    foreignField: 'dentist',
    justOne: false
});

const Dentist = mongoose.model('Dentist', DentistSchema);
module.exports = { AreaOfExpertiseList, Dentist };
