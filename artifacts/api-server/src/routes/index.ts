import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tavlerRouter from "./tavler";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(storageRouter);
router.use(tavlerRouter);

export default router;
