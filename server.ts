import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function mapAspectRatio(resolution: string, customRatio?: string): "1:1" | "3:4" | "4:3" | "9:16" | "16:9" {
  if (customRatio && ["1:1", "3:4", "4:3", "9:16", "16:9"].includes(customRatio)) {
    return customRatio as any;
  }
  if (resolution === "512x768" || resolution === "768x1024") return "3:4";
  if (resolution === "768x512" || resolution === "1024x768") return "4:3";
  if (resolution === "1080x1920") return "9:16";
  if (resolution === "1920x1080") return "16:9";
  return "1:1";
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // API Health Check
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      hasApiKey: !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY",
    });
  });

  // Real Image Generation API Endpoint
  app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt, style, resolution = "512x512", aspectRatio: reqRatio, seed } = req.body;
      if (!prompt || typeof prompt !== "string") {
        return res.status(400).json({ error: "Valid prompt is required" });
      }

      const ratio = mapAspectRatio(resolution, reqRatio);
      const styleSuffix = style && style !== "Raw / Neutral" ? `, ${style} style, 8k resolution, highly detailed, photorealistic, masterpiece` : ", highly detailed, masterpiece";
      const fullPrompt = `${prompt}${styleSuffix}`;
      console.log(`[Server] Generating real image for prompt: "${fullPrompt}", ratio: ${ratio}`);

      const ai = getAiClient();

      // 1. Try Gemini Image Generation (gemini-3.1-flash-lite-image)
      if (ai) {
        try {
          console.log("[Server] Calling gemini-3.1-flash-lite-image...");
          const response = await ai.models.generateContent({
            model: "gemini-3.1-flash-lite-image",
            contents: {
              parts: [{ text: fullPrompt }],
            },
            config: {
              imageConfig: {
                aspectRatio: ratio,
              },
            },
          });

          for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData && part.inlineData.data) {
              const mime = part.inlineData.mimeType || "image/png";
              const dataUrl = `data:${mime};base64,${part.inlineData.data}`;
              console.log("[Server] Successfully generated image via gemini-3.1-flash-lite-image");
              return res.json({ imageUrl: dataUrl, source: "gemini-3.1-flash-lite-image" });
            }
          }
        } catch (geminiErr: any) {
          console.warn("[Server] gemini-3.1-flash-lite-image failed, trying imagen-3.0-generate-002...", geminiErr?.message || geminiErr);
        }

        // 2. Try Imagen 3 (imagen-3.0-generate-002)
        try {
          console.log("[Server] Calling imagen-3.0-generate-002...");
          const response = await ai.models.generateImages({
            model: "imagen-3.0-generate-002",
            prompt: fullPrompt,
            config: {
              numberOfImages: 1,
              aspectRatio: ratio,
              outputMimeType: "image/jpeg",
            },
          });

          const b64 = response.generatedImages?.[0]?.image?.imageBytes;
          if (b64) {
            const dataUrl = `data:image/jpeg;base64,${b64}`;
            console.log("[Server] Successfully generated image via imagen-3.0-generate-002");
            return res.json({ imageUrl: dataUrl, source: "imagen-3.0-generate-002" });
          }
        } catch (imagenErr: any) {
          console.warn("[Server] imagen-3.0-generate-002 failed:", imagenErr?.message || imagenErr);
        }
      }

      // 3. Fallback to Direct High-Definition Neural Synthesis Engine (Pollinations / Cloud Diffusion)
      console.log("[Server] Using High-Definition Neural Cloud Diffusion engine...");
      const [wStr, hStr] = resolution.split("x");
      let width = parseInt(wStr, 10) || 512;
      let height = parseInt(hStr, 10) || 512;
      
      // Ensure dimensions are reasonable multiples of 8 for diffusion
      width = Math.min(1024, Math.max(256, Math.round(width / 8) * 8));
      height = Math.min(1024, Math.max(256, Math.round(height / 8) * 8));

      const randomSeed = seed || Math.floor(Math.random() * 1000000);
      const encodedPrompt = encodeURIComponent(fullPrompt);
      const diffusionUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&seed=${randomSeed}&nologo=true&model=flux`;

      console.log(`[Server] Fetching real image from diffusion pipeline: ${diffusionUrl}`);
      const imageResponse = await fetch(diffusionUrl, {
        headers: {
          "User-Agent": "NVK-Create-App/1.0",
        },
      });

      if (!imageResponse.ok) {
        throw new Error(`Cloud diffusion service responded with status ${imageResponse.status}`);
      }

      const buffer = await imageResponse.arrayBuffer();
      const base64Data = Buffer.from(buffer).toString("base64");
      const contentType = imageResponse.headers.get("content-type") || "image/jpeg";
      const dataUrl = `data:${contentType};base64,${base64Data}`;

      console.log("[Server] Successfully fetched and converted real image to base64");
      return res.json({
        imageUrl: dataUrl,
        source: "flux-cloud-diffusion",
      });
    } catch (err: any) {
      console.error("[Server] Image generation error:", err);
      return res.status(500).json({
        error: err?.message || "Failed to generate image",
      });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
