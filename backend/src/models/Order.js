import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    order_id: {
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
    customer_name: {
      type: String,
      required: true,
      trim: true,
    },
    created_at: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: ["packed", "shipped", "delivered", "returned"],
    },
    courier: {
      type: String,
      default: "",
      trim: true,
    },
    awb: {
      type: String,
      default: "",
      trim: true,
    },
    pincode: {
      type: String,
      required: true,
      trim: true,
    },
    items: {
      type: String,
      required: true,
      trim: true,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

// Compound index for fast customer order lookup sorted newest-first
orderSchema.index({ customer_phone: 1, created_at: -1 });

// Partial unique index on AWB: enforces uniqueness for shipped/delivered/returned
// orders while allowing multiple "packed" orders with an empty awb ("").
orderSchema.index(
  { awb: 1 },
  {
    unique: true,
    partialFilterExpression: { awb: { $type: "string", $gt: "" } },
  }
);

// Index for delayed-shipment alert queries (status = "shipped" & created_at < 7d ago)
orderSchema.index({ status: 1, created_at: 1 });

const Order = mongoose.model("Order", orderSchema);
export default Order;

