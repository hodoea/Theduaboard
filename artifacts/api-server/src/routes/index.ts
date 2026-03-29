import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tavlerRouter from "./tavler";

const router: IRouter = Router();

router.use(healthRouter);
router.use(tavlerRouter);

export default router;
