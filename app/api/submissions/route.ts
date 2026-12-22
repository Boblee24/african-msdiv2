import { NextResponse } from "next/server";
import { sql, initDb } from "@/lib/db";
import {
  validateDepthReading,
  getPointsWithinRadius,
} from "@/lib/mlValidation";

// The portal is public, so cap how fast anyone can fill the table.
const MAX_PINGS_PER_MINUTE = 60;

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return bad("Body must be JSON");
    const { vessel_id, lat, lon, depth_m, reading_datetime } = body;

    if (typeof vessel_id !== "string" || !/^[\w .\-]{1,100}$/.test(vessel_id)) {
      return bad("vessel_id must be 1-100 letters, digits, spaces, dots or dashes");
    }

    const latNum = parseFloat(lat);
    const lonNum = parseFloat(lon);
    const depthNum = parseFloat(depth_m);
    if (!(Math.abs(latNum) <= 90) || !(Math.abs(lonNum) <= 180)) {
      return bad("lat must be within ±90 and lon within ±180");
    }
    if (!(Math.abs(depthNum) <= 12000)) return bad("depth_m must be a number within ±12000");

    const reading = reading_datetime ? new Date(reading_datetime) : new Date();
    if (isNaN(reading.getTime())) return bad("reading_datetime must be a valid date");

    await initDb();

    const [{ recent }] = await sql`
      SELECT COUNT(*)::int AS recent FROM csb_submissions
      WHERE created_at > NOW() - INTERVAL '1 minute'
    `;
    if (recent >= MAX_PINGS_PER_MINUTE) return bad("Too many pings right now. Try again in a minute.", 429);

    // Fetch all existing validated official points for context
    const existingPoints = await sql`
      SELECT lat, lon, depth_m FROM datasets
      WHERE confidence_level = 'high'
    `;

    // Also include previously validated CSB points
    const validatedCsb = await sql`
      SELECT lat, lon, depth_m FROM csb_submissions
      WHERE validation_status = 'validated'
    `;

    const allReference = [
      ...existingPoints.map((p) => ({
        lat: parseFloat(p.lat),
        lon: parseFloat(p.lon),
        depth_m: parseFloat(p.depth_m),
      })),
      ...validatedCsb.map((p) => ({
        lat: parseFloat(p.lat),
        lon: parseFloat(p.lon),
        depth_m: parseFloat(p.depth_m),
      })),
    ];

    const nearbyPoints = getPointsWithinRadius(allReference, latNum, lonNum, 10);

    // Run ML quality control
    const validation = validateDepthReading(depthNum, latNum, lonNum, nearbyPoints);

    // Save to database (rejected points still logged for audit)
    const rdDatetime = reading.toISOString();

    const inserted = await sql`
      INSERT INTO csb_submissions (
        vessel_id, lat, lon, depth_m, reading_datetime,
        validation_status, validation_reason
      ) VALUES (
        ${vessel_id}, ${latNum}, ${lonNum}, ${depthNum},
        ${rdDatetime}, ${validation.status}, ${validation.reason}
      )
      RETURNING id, vessel_id, lat, lon, depth_m, reading_datetime,
                validation_status, validation_reason, created_at
    `;

    return NextResponse.json({
      success: true,
      submission: inserted[0],
      validation: {
        status: validation.status,
        reason: validation.reason,
        confidence: validation.confidence,
        nearbyPointsUsed: nearbyPoints.length,
      },
    });
  } catch (error) {
    console.error("POST /api/submissions error:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function GET() {
  try {
    await initDb();
    const submissions = await sql`
      SELECT * FROM csb_submissions ORDER BY created_at DESC LIMIT 200
    `;
    const csbStatsRows = await sql`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE validation_status = 'validated')::int AS validated,
        COUNT(*) FILTER (WHERE validation_status = 'flagged')::int AS flagged,
        COUNT(*) FILTER (WHERE validation_status = 'rejected')::int AS rejected
      FROM csb_submissions
    `;

    return NextResponse.json({
      submissions,
      csbStats: csbStatsRows[0] ?? { total: 0, validated: 0, flagged: 0, rejected: 0 },
    });
  } catch (error) {
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
