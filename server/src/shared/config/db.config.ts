import { Pool } from "pg";
import { env } from "./env";

export const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 10, // 
    idleTimeoutMillis: 30000, // 
    connectionTimeoutMillis: 50000 // 
})

pool.on("error", (error) => {
    console.log("Unexpected PostgreSQL pool error:", error)
})


export async function connectDatabase() {
    try {
        const client = await pool.connect();
        console.log("PostgreSQL connected successfully");
        client.release();
    } catch (error) {
        console.error("PostgreSQL connection failed:", error);
        throw error;
    }

}