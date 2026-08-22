export interface PromptPreset {
  id: string;
  name: string;
  category: string;
  description: string;
  promptSnippet: string;
  recommendedStyle?: string;
  iconName?: string;
}

export const PROMPT_PRESETS: PromptPreset[] = [
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Style',
    category: 'Digital & Sci-Fi',
    description: 'Neon-lit futuristic cityscapes, rain-slicked streets, and holographic glow',
    promptSnippet: 'cyberpunk style, neon lights, rain slicked streets at night, glowing holographic displays, high tech futuristic cityscape, volumetric mist, octave render, 8k resolution',
    recommendedStyle: 'Sci-Fi'
  },
  {
    id: 'oil-painting',
    name: 'Oil Painting',
    category: 'Fine Art',
    description: 'Rich impasto brushstrokes, classic canvas texture, dramatic chiaroscuro',
    promptSnippet: 'masterpiece oil painting, visible textured impasto brushstrokes, rich color palette, dramatic chiaroscuro lighting, classic fine art style on canvas',
    recommendedStyle: 'Fantasy'
  },
  {
    id: 'photorealistic-portrait',
    name: 'Photorealistic Portrait',
    category: 'Photography',
    description: 'Crisp studio portrait with shallow depth of field and soft rim lighting',
    promptSnippet: 'cinematic studio portrait photography, soft Rembrandt lighting, 85mm lens, sharp focus on eyes, ultra realistic skin texture, shallow depth of field, 8k professional photo',
    recommendedStyle: 'Realistic'
  },
  {
    id: 'dark-fantasy',
    name: 'Dark Fantasy',
    category: 'Concept Art',
    description: 'Eerie gothic landscapes, mystical fog, ancient ruins, and dark magic vibes',
    promptSnippet: 'dark fantasy art, ancient gothic ruins shrouded in ethereal mist, eerie moonlight, obsidian spires, intricate dark magic sigils, atmospheric matte painting',
    recommendedStyle: 'Fantasy'
  },
  {
    id: 'synthwave',
    name: 'Retro Synthwave',
    category: 'Digital & Sci-Fi',
    description: '80s retro-futurism, wireframe grids, chrome reflections, and magenta sunsets',
    promptSnippet: '80s retro synthwave style, vibrant magenta and cyan sunset, wireframe perspective grid road, chrome reflection, nostalgic arcade aesthetic, high contrast',
    recommendedStyle: 'NVK Future'
  },
  {
    id: 'architectural-viz',
    name: 'Architectural Viz',
    category: 'Design & Architecture',
    description: 'Ultra-modern minimalist villa with floor-to-ceiling glass and natural light',
    promptSnippet: 'architectural visualization, modern minimalist luxury residence, sleek concrete and timber, floor to ceiling glass windows, lush surrounding pine forest, golden hour sunlight',
    recommendedStyle: 'Architecture'
  },
  {
    id: 'isometric-3d',
    name: 'Isometric 3D',
    category: 'Digital & Sci-Fi',
    description: 'Charming miniature 3D isometric room or island, vibrant lighting',
    promptSnippet: 'cute isometric 3D render, miniature diorama, vibrant pastel color palette, soft ambient occlusion lighting, Octane render, clean tilt-shift lens effect',
    recommendedStyle: 'Product Render'
  },
  {
    id: 'moody-watercolor',
    name: 'Moody Watercolor',
    category: 'Fine Art',
    description: 'Fluid watercolor washes, ink line accents, and expressive color bleeds',
    promptSnippet: 'expressive watercolor painting, soft fluid color bleeds, delicate ink line details, wet-on-wet technique, atmospheric misty aesthetic on cold-press paper',
    recommendedStyle: 'Fantasy'
  },
  {
    id: 'futuristic-automotive',
    name: 'Futuristic Automotive',
    category: 'Design & Architecture',
    description: 'Aerodynamic hypercar concept in a sleek studio, carbon fiber details',
    promptSnippet: 'sleek aerodynamic concept hypercar, carbon fiber bodywork, glowing LED light strips, dark reflective studio floor, cinematic ray-traced reflections, 8k',
    recommendedStyle: 'Automotive'
  },
  {
    id: 'haute-couture',
    name: 'Haute Couture',
    category: 'Photography',
    description: 'High-fashion editorial model, avant-garde garment design, dramatic lighting',
    promptSnippet: 'high fashion editorial photography, avant-garde haute couture garment, dramatic studio rim light, Vogue magazine aesthetic, sleek elegant composition, sharp focus',
    recommendedStyle: 'Fashion'
  },
  {
    id: 'anime-concept',
    name: 'Anime Concept',
    category: 'Concept Art',
    description: 'Vibrant hand-drawn anime aesthetic with dramatic clouds and cinematic color',
    promptSnippet: 'vibrant anime concept art, Makoto Shinkai aesthetic, dramatic cumulus clouds in azure sky, cinematic lighting, highly detailed background scenery, cel shaded',
    recommendedStyle: 'Fantasy'
  },
  {
    id: 'surrealist-dream',
    name: 'Surrealist Dream',
    category: 'Fine Art',
    description: 'Dreamlike surreal composition with floating elements and impossible physics',
    promptSnippet: 'surrealist dreamscape art, floating architectural islands, impossible geometry, melting clocks and celestial light, Salvador Dali inspired, otherworldly atmosphere',
    recommendedStyle: 'Fantasy'
  }
];
