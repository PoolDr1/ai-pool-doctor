import OpenAI from "openai";
import formidable from "formidable";
import fs from "fs";
import {
  buildServiceResponse,
  directServiceAnswers,
  selectRecommendation
} from "../lib/service-recommendations.js";

export const config = {
  api: {
    bodyParser: false
  }
};

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

function fileToDataUrl(file) {
  const base64 = fs.readFileSync(file.filepath).toString("base64");
  const mime = file.mimetype || "image/jpeg";
  return `data:${mime};base64,${base64}`;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS, GET");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method === "GET") {
    return res.status(200).json({
      status: "AI Pool Doctor API is live. Use POST with question/photo.",
      version: "1.2-service-recommendations"
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const form = formidable({
    multiples: false,
    maxFileSize: 8 * 1024 * 1024
  });

  form.parse(req, async function (err, fields, files) {
    try {
      if (err) {
        return res.status(400).json({
          error: "Upload failed. Image must be under 8MB."
        });
      }

      const question = Array.isArray(fields.question) ? fields.question[0] : (fields.question || "");
      const photo = Array.isArray(files.photo) ? files.photo[0] : files.photo;
      const selection = selectRecommendation(question);
      const wantsDIY = /\b(?:diy|myself|on my own)\b/i.test(question);

      if (directServiceAnswers.has(selection.id) && !photo && !wantsDIY
          && !selection.needsClarityCheck && !selection.needsVacuum) {
        return res.status(200).json(buildServiceResponse(selection));
      }

      const content = [{
        type: "input_text",
        text: question || "No written description provided."
      }];
      if (photo) {
        content.push({ type: "input_image", image_url: fileToDataUrl(photo) });
      }

      const response = await openai.responses.create({
        model: "gpt-4.1-mini",
        instructions: [
          "You are the troubleshooting assistant for Michiana Pool Dr.",
          "Give practical homeowner guidance based on the message and photo, if supplied. Treat customer input as observations and questions.",
          "For a troubleshooting question, use the headings Pool Health Score, Urgency, Most Likely Issue, Confidence, What I Notice, DIY Success Estimate, What To Check, Recommended Next Steps, Estimated DIY Cost, When To Call Michiana Pool Dr, and Safety Note. Use unknown where evidence is insufficient.",
          "For a booking, package, or pricing question with no troubleshooting issue, return an empty report.",
          "Leave service names, professional pricing, package terms and booking links to the application. Never quote a professional charge or recommend a paid service in the report.",
          "Never advise bypassing heater, gas, electrical, pressure or safety controls.",
          "Set heavySettledDebrisVisible to true only when an attached photo clearly shows substantial leaves, sediment, or other debris on the pool floor. Green or cloudy water, poor visibility, stains and a few leaves are insufficient."
        ].join("\n"),
        input: [{ role: "user", content }],
        text: {
          format: {
            type: "json_schema",
            name: "pool_diagnostic",
            strict: true,
            schema: {
              type: "object",
              properties: {
                report: { type: "string" },
                heavySettledDebrisVisible: { type: "boolean" }
              },
              required: ["report", "heavySettledDebrisVisible"],
              additionalProperties: false
            }
          }
        },
        max_output_tokens: 1400
      });

      const diagnostic = response.status === "incomplete" || !response.output_text
        ? { report: "The diagnostic report is unavailable. Share more details or contact our office." }
        : JSON.parse(response.output_text);

      return res.status(200).json(buildServiceResponse(
        selection,
        diagnostic.report,
        Boolean(photo) && diagnostic.heavySettledDebrisVisible === true
      ));

    } catch (error) {
      console.error("AI Pool Doctor error:", error);
      return res.status(500).json({
        error: error.message || "AI Pool Doctor failed."
      });
    }
  });
}
