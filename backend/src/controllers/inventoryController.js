import InventoryItem from '../models/InventoryItem.js';

export async function listInventory(req, res) {
  const filter = req.user.role === 'ADMIN' ? {} : { active: true };
  const items = await InventoryItem.find(filter).sort({ name: 1 });
  res.json({ items });
}
export async function createInventory(req, res) {
  const { name, sku, quantity, description, category, unit } = req.body;
  if (!name?.trim() || !sku?.trim() || !Number.isInteger(Number(quantity)) || Number(quantity) < 0)
    return res.status(400).json({ message: 'Name, SKU and a non-negative whole-number quantity are required' });
  const item = await InventoryItem.create({ name, sku, quantity: Number(quantity), description, category, unit });
  res.status(201).json({ item });
}
export async function updateInventory(req, res) {
  const allowed = ['name', 'description', 'category', 'unit', 'active', 'quantity'];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  if ('quantity' in updates && (!Number.isInteger(Number(updates.quantity)) || Number(updates.quantity) < 0))
    return res.status(400).json({ message: 'Quantity must be a non-negative whole number' });
  const item = await InventoryItem.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!item) return res.status(404).json({ message: 'Inventory item not found' });
  res.json({ item });
}
export async function deleteInventory(req, res) {
  const item = await InventoryItem.findByIdAndUpdate(req.params.id, { active: false }, { new: true });
  if (!item) return res.status(404).json({ message: 'Inventory item not found' });
  res.json({ message: 'Inventory item deactivated' });
}
