const Content = require('../models/Content');
const User = require('../models/User');
const { ErrorResponse } = require('../middleware/errorMiddleware');
const cloudinary = require('../utils/cloudinary');
const streamifier = require('streamifier');

exports.uploadContent = async (req, res, next) => {
  const { grade, subject, type, title, payload } = req.body;

  if (!grade || !subject || !type || !title) {
    return next(new ErrorResponse('Please provide grade, subject, type, and title', 400));
  }

  let fileUrl = null;
  let fileName = null;
  let url = null;
  let note = null;

  try {
    if (type === 'Link') {
      if (!payload || !payload.match(/https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/)) {
        return next(new ErrorResponse('Please enter a valid URL starting with http(s)://', 400));
      }
      url = payload;
    } else if (type === 'Note' || type === 'Question') {
      if (!payload) {
        return next(new ErrorResponse('Please enter some note/question text.', 400));
      }
      note = payload;
    } else if (type === 'File') {
      if (!req.file) {
        return next(new ErrorResponse('Please attach a file.', 400));
      }

      // Upload to Cloudinary using stream
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder: 'ums_content', resource_type: 'auto' },
        async (error, result) => {
          if (error) {
            return next(new ErrorResponse('Cloudinary upload failed', 500));
          }

          fileUrl = result.secure_url;
          fileName = req.file.originalname;

          try {
            const newContent = await Content.create({
              grade,
              subject,
              type,
              title,
              url,
              note,
              fileUrl,
              fileName,
              uploadedBy: req.user.id
            });

            res.status(201).json({
              success: true,
              data: newContent
            });
          } catch (createErr) {
            next(createErr);
          }
        }
      );

      // Create stream from buffer and pipe to Cloudinary
      streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
      return; // Response is sent in the callback
    }

    // For non-file types
    const newContent = await Content.create({
      grade,
      subject,
      type,
      title,
      url,
      note,
      fileUrl,
      fileName,
      uploadedBy: req.user.id
    });

    res.status(201).json({
      success: true,
      data: newContent
    });
  } catch (err) {
    next(err);
  }
};

exports.getContents = async (req, res, next) => {
  try {
    let query = {};

    if (req.user.role === 'student') {
      const student = await User.findById(req.user.id);
      if (!student) {
        return next(new ErrorResponse('Student not found', 404));
      }
      query.grade = student.grade;
      query.subject = { $in: student.subjects };
    }

    const contents = await Content.find(query).sort({ createdAt: