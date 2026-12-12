import {z} from "zod";
import { loginSchema } from "../authentication.validation.js";

export type LoginDto=z.infer<typeof loginSchema>