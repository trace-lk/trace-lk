import mongoose from 'mongoose';

const facilitatorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    designation: {
      type: String,
      default: '',
      trim: true,
    },
    role: {
      type: String,
      default: 'Session Lead',
      trim: true,
    },
    avatar: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { _id: false }
);

const workshopSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a workshop title'],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    coverImage: {
      type: String,
      default: '',
    },
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Program',
      required: [true, 'Workshop must belong to a parent program'],
    },
    programSlug: {
      type: String,
      required: true,
    },
    programTitle: {
      type: String,
      default: '',
    },
    date: {
      type: String,
      default: '',
    },
    startTime: {
      type: String,
      default: '',
    },
    endTime: {
      type: String,
      default: '',
    },
    venue: {
      type: String,
      required: [true, 'Please provide a venue or meeting link'],
      default: 'TRACE Expert City, Bay 05, Maradana',
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    meetingLink: {
      type: String,
      default: '',
    },
    speakerName: {
      type: String,
      default: '',
      trim: true,
    },
    speakerDescription: {
      type: String,
      default: '',
    },
    speakerAvatar: {
      type: String,
      default: '',
    },
    facilitators: {
      type: [facilitatorSchema],
      default: [],
    },
    topicsCovered: {
      type: [String],
      default: [],
    },
    learningOutcomes: {
      type: [String],
      default: [],
    },
    additionalInstructions: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Upcoming', 'Ongoing', 'Completed', 'Cancelled'],
      default: 'Upcoming',
    },
    capacity: {
      type: Number,
      default: 50,
    },
    rsvps: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Index to quickly look up workshops by program
workshopSchema.index({ programId: 1, status: 1 });
workshopSchema.index({ status: 1, date: 1 });
workshopSchema.index({ programSlug: 1, slug: 1 }, { unique: true });

const Workshop = mongoose.model('Workshop', workshopSchema);
export default Workshop;

