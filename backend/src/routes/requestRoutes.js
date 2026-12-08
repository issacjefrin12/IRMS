import { Router } from 'express';
import { createRequest, listRequests, reviewRequest } from '../controllers/requestController.js';
import { allowRoles, protect } from '../middleware/auth.js';
const router = Router();
router.use(protect);
router.get('/', listRequests);
router.post('/', allowRoles('STAFF'), createRequest);
router.patch('/:id/review', allowRoles('ADMIN'), reviewRequest);
export default router;
