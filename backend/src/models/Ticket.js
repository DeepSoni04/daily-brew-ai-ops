import mongoose from "mongoose";

const ticketSchema = new mongoose.Schema(
  {
    ticket_id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer_phone: {
      type: String,
      required: true,
      trim: true,
    },
    created_at: {
      type: Date,
      required: true,
    },
    channel: {
      type: String,
      required: true,
      enum: ["whatsapp", "email", "instagram", "chat"],
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      required: true,
      enum: ["open", "closed"],
      default: "open",
    },
    sent_reply: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

// Index for listing open tickets newest-first
ticketSchema.index({ status: 1, created_at: -1 });

// Index for counting open tickets per customer (repeat-ticket alerts)
ticketSchema.index({ customer_phone: 1, status: 1 });

const Ticket = mongoose.model("Ticket", ticketSchema);
export default Ticket;

