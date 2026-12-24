import mongoose, { Schema } from 'mongoose';

const bookingSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    slot: {
      type: Schema.Types.ObjectId,
      ref: 'Slot',
      required: true,
    },

    service: {
      type: Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },

    status: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed',
    },

    cancelledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Only one confirmed booking can exist for a slot.
bookingSchema.index(
  { slot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: 'confirmed',
    },
  }
);

// Optimize the My Bookings query.
bookingSchema.index({
  user: 1,
  createdAt: -1,
});

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;
