import mongoose from 'mongoose';

const inventoryRequestSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  purpose: { type: String, trim: true, maxlength: 500, default: '' },
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
  adminNote: { type: String, trim: true, maxlength: 500, default: '' }
}, { timestamps: true });
export default mongoose.model('InventoryRequest', inventoryRequestSchema);
