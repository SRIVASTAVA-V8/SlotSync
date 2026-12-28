
import mongoose, { Schema } from 'mongoose';

const slotSchema = new Schema(
  {
    service: {
      type: Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },

    startTime: {
      type: Date,
      required: true,
    },

    endTime: {
      type: Date,
      required: true,
    },

  status: {
  type: String,
  enum: ['available', 'booked', 'unavailable'],
  default: 'available',
},
unavailableReason: {
  type: String,
  trim: true,
  maxlength: 250,
},
unavailableBy: {
  type: Schema.Types.ObjectId,
  ref: 'User',
  default: null,
},
unavailableAt: {
  type: Date,
  default: null,
},
    bookedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate slots for the same service and start time.
slotSchema.index(
  { service: 1, startTime: 1 },
  { unique: true }
);

// Optimize available-slot queries.
slotSchema.index({
  service: 1,
  status: 1,
  startTime: 1,
});

const Slot = mongoose.model('Slot', slotSchema);

export default Slot;
