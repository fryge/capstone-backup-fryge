import "dotenv/config";
import express from "express";
import cors from "cors";
import { assertDb } from "./db.js";
import emissionsRouter from "./routes/emissions.js";
import intensityRouter from "./routes/intensity.js";
import treesRouter from "./routes/trees.js";
import glecRouter from "./routes/glec.js";
import timeseriesRouter from "./routes/timeseries.js";
import vehiclesRouter from "./routes/vehicles.js";

const app = express();
app.use(cors()); // keep CORS ON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// NOTE: Log for checking only
// app.use((req, res, next) => {
//     const startNs = process.hrtime.bigint();
//     const { method, originalUrl } = req;
//     const ip = req.ip;
//     const userAgent = req.get("user-agent");

//     // capture response body preview by wrapping json/send
//     const safeStringify = (val) => {
//         try {
//             return JSON.stringify(val, null, 2);
//         } catch {
//             return "[unserializable]";
//         }
//     };
//     const originalJson = res.json.bind(res);
//     res.json = (body) => {
//         const preview = typeof body === "string" ? body : safeStringify(body);
//         res.locals._responseBodyPreview = preview
//             ? preview.slice(0, 1000)
//             : undefined;
//         return originalJson(body);
//     };
//     const originalSend = res.send.bind(res);
//     res.send = (body) => {
//         const preview = typeof body === "string" ? body : safeStringify(body);
//         res.locals._responseBodyPreview = preview
//             ? preview.slice(0, 1000)
//             : undefined;
//         return originalSend(body);
//     };

//     // capture lightweight snapshots of query/body for logging
//     const hasBody =
//         req.body &&
//         typeof req.body === "object" &&
//         Object.keys(req.body).length > 0;
//     const bodyPreview = hasBody
//         ? JSON.stringify(req.body).slice(0, 1000)
//         : undefined;
//     const hasQuery = req.query && Object.keys(req.query).length > 0;
//     const querySnapshot = hasQuery ? req.query : undefined;

//     res.on("finish", () => {
//         const durationMs = Number(
//             (process.hrtime.bigint() - startNs) / 1000000n
//         );
//         const statusCode = res.statusCode;

//         const message =
//             statusCode >= 500
//                 ? "Server Error"
//                 : statusCode >= 400
//                 ? "Client Error"
//                 : "Success";

//         // 🧠 build safe log payload
//         const logData = {
//             status: statusCode,
//             message,
//             meta: {
//                 method,
//                 url: originalUrl,
//                 ip,
//                 userAgent,
//                 duration: `${durationMs}ms`,
//             },
//         };

//         if (Object.keys(req.query || {}).length > 0) logData.query = req.query;
//         if (req.body && Object.keys(req.body).length > 0)
//             logData.body = req.body;

//         // 🧩 Safe JSON parse for response
//         const preview = res.locals._responseBodyPreview;
//         if (preview) {
//             try {
//                 logData.response = JSON.parse(preview);
//             } catch {
//                 // Fallback if preview is partial or invalid JSON
//                 logData.response = preview;
//             }
//         }

//         console.log("[API]", JSON.stringify(logData, null, 2));
//     });

//     next();
// });

app.get("/api/health", (_req, res) => res.json({ ok: true }));

// ✅ mount routes
app.use("/api/emissions", emissionsRouter);
app.use("/api/emissions", intensityRouter);
app.use("/api/emissions", treesRouter);
app.use("/api/emissions", glecRouter);
app.use("/api/emissions", timeseriesRouter); // provides /comparison and /trees-series   // GET /api/emissions/glec
app.use("/api/emissions", vehiclesRouter);

// listen on all interfaces (so 192.168.x.x works)
const PORT = Number(process.env.PORT || 3001);
const HOST = "0.0.0.0";

assertDb()
    .then(() => {
        app.listen(PORT, HOST, () =>
            console.log(`[api] http://${HOST}:${PORT}`)
        );
    })
    .catch((err) => {
        console.error("DB connection failed:", err);
        process.exit(1);
    });
