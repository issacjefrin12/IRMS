import mongoose from 'mongoose';

const inventoryItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  category: { type: String, trim: true, default: 'General' },
  quantity: { type: Number, required: true, min: 0, validate: Number.isInteger },
  unit: { type: String, trim: true, default: 'units' },
  active: { type: Boolean, default: true }
}, { timestamps: true });
export default mongoose.model('InventoryItem', inventoryItemSchema);
