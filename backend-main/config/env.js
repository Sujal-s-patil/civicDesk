import { z } from "zod";
import dotenv from "dotenv";
dotenv.config();

const envSchema = z.object({
    PORT: z.coerce.number().int().positive().default(8000),
    SECRET_KEY: z.string().min(10, "Secret key is required"),
    DB_HOST: z.string().min(5, "host name is required"),
    DB_USER: z.string().min(1, "user is required"),
    DB_PASSWORD: z.string().min(8, "password is required"),
    DB_NAME: z.string().min(1, "database name is required"),
    NODE_ENV: z.enum(["production", "test", "development"]).default("development"),
    CORS_ORIGINS: z
        .string()
        .transform((value) => value.split(",").map((o) => o.trim()).filter(Boolean))
        .pipe(
            z.array(
                z.string().refine(
                    (o) => URL.canParse(o) && new URL(o).origin === o,
                    "must be an origin like http://localhost:3001"
                )
            ).min(1)
        ),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error("Invalid environment config:");
    console.error("Flattened error:", parsed.error.flatten());
    process.exit(1);
}

export default parsed.data;