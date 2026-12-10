import { Router } from "express";
import {
  handleGetOpenTickets,
  handleGetTicketFlags,
  handleGetTicketSuggestion,
} from "../controllers/ticketController.js";

const router = Router();

router.get("/open", handleGetOpenTickets);
router.get("/flags", handleGetTicketFlags);
router.get("/:id/suggestion", handleGetTicketSuggestion);

export default router;

