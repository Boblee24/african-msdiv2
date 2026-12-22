import { NextResponse } from "next/server";
import { sql, initDb } from "@/lib/db";

export async function GET(request: Request) {
  try {
    await initDb();

    const { searchParams } = new URL(request.url);
    const country = searchParams.get("country");
    const confidence = searchParams.get("confidence");
    const source = searchParams.get("source");

    // Each filter is optional and they combine. survey_date is cast to text so
    // the driver doesn't shift the day through the server's timezone.
    const pick = (v: string | null) => (v && v !== "all" ? v : null);
    const node = pick(country);
    const level = pick(confidence);
    const origin = pick(source);
    const datasets = await sql`
      SELECT id, dataset_id, node_country, node_code, custodian,
             survey_date::text AS survey_date, confidence_level, data_source,
             access_level, lat, lon, depth_m, vertical_datum, horizontal_datum
      FROM datasets
      WHERE (${node}::text IS NULL OR node_code = ${node})
        AND (${level}::text IS NULL OR confidence_level = ${level})
        AND (${origin}::text IS NULL OR data_source = ${origin})
      ORDER BY node_country, id
    `;

    // Keep marker payload bounded, but return full-table CSB counts for stats.
    const submissions = await sql`
      SELECT * FROM csb_submissions ORDER BY created_at DESC LIMIT 150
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
      datasets,
      submissions,
      csbStats: csbStatsRows[0] ?? { total: 0, validated: 0, flagged: 0, rejected: 0 },
    });
  } catch (error) {
    console.error("GET /api/datasets error:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
