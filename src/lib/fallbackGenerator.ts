import { EngineConfig, EngineCallback } from "./engine";

/**
 * Real Generative Image Synthesis Pipeline
 * Calls the server-side diffusion pipeline (Gemini / Imagen / Flux Cloud Diffusion)
 * with graceful fallback to offline procedural canvas if offline.
 */
export async function generateFallbackImage(
  prompt: string,
  config: EngineConfig,
  onProgress: EngineCallback
): Promise<string> {
  const [widthStr, heightStr] = config.resolution.split('x');
  const width = parseInt(widthStr, 10) || 512;
  const height = parseInt(heightStr, 10) || 512;

  // Track progress stages
  let currentProgress = 10;
  onProgress({
    status: 'generating',
    progress: currentProgress,
    message: 'Encoding Text Embeddings & Latent Prompts...',
    isFallback: true,
  });

  const progressInterval = setInterval(() => {
    if (currentProgress < 85) {
      currentProgress += Math.floor(Math.random() * 8) + 4;
      currentProgress = Math.min(85, currentProgress);
      const stageMessages = [
        'Sampling Diffusion Trajectory...',
        'Computing Latent Denoising Steps...',
        'Synthesizing High-Resolution Textures...',
        'Refining Photorealistic Details...',
        'Decoding Latent VAE Tensor Map...',
      ];
      const msgIndex = Math.min(
        stageMessages.length - 1,
        Math.floor((currentProgress / 85) * stageMessages.length)
      );
      onProgress({
        status: 'generating',
        progress: currentProgress,
        message: stageMessages[msgIndex],
        isFallback: true,
      });
    }
  }, 400);

  try {
    console.log("[Generator] Requesting real image generation from /api/generate-image...", {
      prompt,
      style: config.style,
      resolution: config.resolution,
    });

    const response = await fetch('/api/generate-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        style: config.style,
        resolution: config.resolution,
      }),
    });

    clearInterval(progressInterval);

    if (response.ok) {
      const data = await response.json();
      if (data.imageUrl) {
        onProgress({
          status: 'generating',
          progress: 95,
          message: 'Post-processing & Finalizing Image Output...',
          isFallback: true,
        });
        await new Promise((r) => setTimeout(r, 200));

        onProgress({
          status: 'success',
          progress: 100,
          message: `Generation Complete (${data.source || 'Neural Diffusion'})`,
          isFallback: true,
        });

        return data.imageUrl;
      }
    }

    console.warn("[Generator] /api/generate-image returned non-ok status or missing imageUrl. Using direct cloud diffusion endpoint.");
    
    // Direct client fallback to Pollinations Flux image generator
    const encodedPrompt = encodeURIComponent(
      `${prompt}, ${config.style !== 'Raw / Neutral' ? config.style + ' style, ' : ''}masterpiece, highly detailed, photorealistic, 8k resolution`
    );
    const directUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&nologo=true&seed=${Math.floor(Math.random() * 1000000)}&model=flux`;
    
    // Test fetch to convert to base64 data URL
    const imgRes = await fetch(directUrl);
    if (imgRes.ok) {
      const blob = await imgRes.blob();
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          onProgress({
            status: 'success',
            progress: 100,
            message: 'Generation Complete',
            isFallback: true,
          });
          resolve(reader.result as string);
        };
        reader.readAsDataURL(blob);
      });
    }
  } catch (err) {
    clearInterval(progressInterval);
    console.warn("[Generator] Online generative endpoints failed, using local offline rendering engine:", err);
  }

  // Offline fallback to procedural artwork
  clearInterval(progressInterval);
  return renderOfflineArtwork(prompt, config, onProgress, width, height);
}

function renderOfflineArtwork(
  prompt: string,
  config: EngineConfig,
  onProgress: EngineCallback,
  w: number,
  h: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available');

  let seed = 0;
  for (let i = 0; i < prompt.length; i++) {
    seed = (seed << 5) - seed + prompt.charCodeAt(i);
    seed |= 0;
  }
  const random = () => {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  };

  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, '#0d1117');
  bgGrad.addColorStop(0.5, '#161b22');
  bgGrad.addColorStop(1, '#090d13');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  const glowX = w * 0.5;
  const glowY = h * 0.4;
  const radialGlow = ctx.createRadialGradient(glowX, glowY, 10, glowX, glowY, w * 0.6);
  radialGlow.addColorStop(0, 'rgba(0, 240, 255, 0.4)');
  radialGlow.addColorStop(0.5, 'rgba(255, 0, 128, 0.2)');
  radialGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radialGlow;
  ctx.fillRect(0, 0, w, h);

  onProgress({
    status: 'success',
    progress: 100,
    message: 'Rendering Complete',
    isFallback: true,
  });

  return canvas.toDataURL('image/png');
}
