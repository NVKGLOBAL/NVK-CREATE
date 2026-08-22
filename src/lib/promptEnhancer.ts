export function enhancePrompt(prompt: string, style: string): string {
  const base = prompt.trim();
  if (!base) return "";

  const enhancements: Record<string, string> = {
    "NVK Future": "Tesla-inspired, SpaceX aesthetic, minimalist, clean lines, high contrast, pristine, 8k resolution, Unreal Engine 5 render, cinematic lighting",
    "Cinematic": "cinematic lighting, dramatic shadows, depth of field, 35mm lens, highly detailed, photorealistic, volumetric fog",
    "Realistic": "ultra realistic, highly detailed, photorealistic, 8k resolution, raw photo, sharp focus, natural lighting",
    "Product Render": "studio lighting, plain background, crisp details, commercial product photography, 8k, octane render",
    "Architecture": "architectural photography, golden hour, photorealistic, highly detailed, wide angle lens, beautiful lighting",
    "Automotive": "automotive photography, sleek, reflective surface, studio lighting, highly detailed, 8k, octane render",
    "Fashion": "editorial fashion photography, high fashion, vogue, studio lighting, detailed fabric textures, 8k",
    "Sci-Fi": "cyberpunk, futuristic, neon lights, highly detailed, 8k, concept art, sci-fi environment",
    "Fantasy": "epic fantasy, ethereal, magical lighting, highly detailed, 8k, concept art, majestic"
  };

  const suffix = enhancements[style] || enhancements["Realistic"];
  
  return `${base}, ${suffix}`;
}
