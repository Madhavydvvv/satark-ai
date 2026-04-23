import { Router, type IRouter } from "express";
import { EXAMPLES } from "../lib/examples";

const router: IRouter = Router();

router.get("/examples", (_req, res) => {
  res.json({ examples: EXAMPLES });
});

export default router;
