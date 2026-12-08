import mongoose from 'mongoose';
import InventoryItem from '../models/InventoryItem.js';
import InventoryRequest from '../models/InventoryRequest.js';

export async function createRequest(req, res) {
  const { itemId, quantity, purpose } = req.body;
  const qty = Number(quantity);
  if (!mongoose.isValidObjectId(itemId) || !Number.isInteger(qty) || qty < 1)
    return res.status(400).json({ message: 'Select a valid item and enter a whole-number quantity greater than zero' });
  const item = await InventoryItem.findOne({ _id: itemId, active: true });
  if (!item) return res.status(404).json({ message: 'Inventory item not found or inactive' });
  // Critical assignment rule: reject at the API if requested quantity exceeds current stock.
  if (qty > item.quantity) return res.status(400).json({ message: `Requested quantity exceeds available stock (${item.quantity} ${item.unit} available)` });
  const request = await InventoryRequest.create({ item: item._id, requestedBy: req.user._id, quantity: qty, purpose });
  await request.populate('item', 'name sku unit quantity');
  res.status(201).json({ request });
}

export async function listRequests(req, res) {
  const filter = req.user.role === 'ADMIN' ? {} : { requestedBy: req.user._id };
  const requests = await InventoryRequest.find(filter)
    .populate('item', 'name sku unit quantity').populate('requestedBy', 'name email')
    .populate('reviewedBy', 'name').sort({ createdAt: -1 });
  res.json({ requests });
}

export async function reviewRequest(req, res) {
  const { status, adminNote = '' } = req.body;
  if (!['APPROVED', 'REJECTED'].includes(status)) return res.status(400).json({ message: 'Status must be APPROVED or REJECTED' });
  const request = await InventoryRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  if (request.status !== 'PENDING') return res.status(409).json({ message: 'Only pending requests can be reviewed' });

  // Atomically reserve stock first. MongoDB's conditional update prevents overselling,
  // including when multiple administrators approve requests at the same time.
  if (status === 'APPROVED') {
    const item = await InventoryItem.findOneAndUpdate(
      { _id: request.item, active: true, quantity: { $gte: request.quantity } },
      { $inc: { quantity: -request.quantity } }, { new: true }
    );
    if (!item) return res.status(409).json({ message: 'Insufficient available stock. The request cannot be approved.' });
  }

  // Claim only a still-pending request. If another admin won the race, compensate
  // the stock decrement so the same request can never consume stock twice.
  const updated = await InventoryRequest.findOneAndUpdate(
    { _id: request._id, status: 'PENDING' },
    { $set: { status, adminNote: String(adminNote).slice(0, 500), reviewedBy: req.user._id, reviewedAt: new Date() } },
    { new: true }
  );
  if (!updated) {
    if (status === 'APPROVED') await InventoryItem.updateOne({ _id: request.item }, { $inc: { quantity: request.quantity } });
    return res.status(409).json({ message: 'This request has already been reviewed' });
  }
  await updated.populate([{ path: 'item', select: 'name sku unit quantity' }, { path: 'requestedBy', select: 'name email' }, { path: 'reviewedBy', select: 'name' }]);
  res.json({ request: updated });
}
