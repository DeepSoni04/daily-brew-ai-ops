import { Router } from "express";
import {
  handleGetDelayedOrders,
  handleSearchOrders,
} from "../controllers/orderController.js";

const router = Router();

router.get("/search", handleSearchOrders);
router.get("/delayed", handleGetDelayedOrders);

export default router;

