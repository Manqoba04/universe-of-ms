const mongoose = require('mongoose');

const ContentSchema = new mongoose.Schema({
  grade: {
    type: String,
    required: [true, 'Please select a grade'],
    enum: ['8', '9', '10', '11', '12', 'rewrite']
  },
  subject: {
    type: String,
    required: [true, 'Please select a subject']
  },
  type: {
    type: String,
    required: [true, 'Please select a content type'],
    enum: ['Link', 'File', 'Note', 'Question']
  },
  title: {
    type: String,
    required: [true, 'Please add a title'],
    trim: true,
    maxlength: [80, 'Title cannot be more than 80 characters']
  },
  url: {
    type: String,
    match: [
      /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/,
      'Please use a valid URL with HTTP or HTTPS'
    ]
  },
  note: {
    type: String
  },
  fileUrl: {
    type: String
  },
  fileName: {
    type: String
  },
  uploadedBy: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

ContentSchema.index({ grade: 1, subject: 1 });

module.exports = mongoose.model('Content', ContentSchema);