export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { prompt, style } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const KLING_API_KEY = process.env.KLING_API_KEY;

    if (!KLING_API_KEY) {
      return res.status(500).json({ error: 'KLING_API_KEY not configured. Add it in Vercel environment variables.' });
    }

    const lowerPrompt = prompt.toLowerCase();
    let styleEnhancement = "photorealistic, 4k, unreal engine 5 render, ray tracing, cinematic game camera";

    // Detect specific game styles from the user prompt or style dropdown
    if (lowerPrompt.includes("gta") || lowerPrompt.includes("grand theft auto") || lowerPrompt.includes("police chase")) {
      styleEnhancement = "Grand Theft Auto VI open-world game engine footage, RAGE engine, hyper-realistic third-person view, cinematic police car chase, neon reflections on wet asphalt, 4k 60fps gaming graphics";
    } else if (lowerPrompt.includes("roblox")) {
      styleEnhancement = "Roblox game footage, characteristic blocky avatar styling, smooth Roblox Studio lighting, vibrant colorful 3D metaverse graphics";
    } else if (lowerPrompt.includes("minecraft")) {
      styleEnhancement = "Minecraft gameplay footage, ray-traced shaders, voxel block aesthetics, realistic lighting and water reflections on blocks, first-person view";
    } else if (lowerPrompt.includes("pubg") || lowerPrompt.includes("battle royale")) {
      styleEnhancement = "PUBG Mobile battle royale gameplay footage, Unreal Engine 4 tactical shooter graphics, third-person combat action, realistic military environment";
    } else if (lowerPrompt.includes("fortnite")) {
      styleEnhancement = "Fortnite gameplay footage, Unreal Engine 5 stylized cartoon-realism, vibrant battle royale graphics, third-person shooter action";
    } else if (style && style.toLowerCase().includes("gaming")) {
      styleEnhancement = "next-gen video game gameplay footage, Unreal Engine 5, ray-traced reflections, dynamic action camera tracking, ultra-detailed textures";
    } else if (style && style.toLowerCase().includes("cinematic")) {
      styleEnhancement = "Hollywood blockbuster movie scene, anamorphic lens, dramatic lighting, photorealistic 8k, volumetric smoke";
    } else if (style && style.toLowerCase().includes("animation")) {
      styleEnhancement = "high-end 3D Pixar & Disney animation style, vibrant colors, detailed textures, expressive character design";
    } else if (style && style.toLowerCase().includes("digital")) {
      styleEnhancement = "cyberpunk aesthetic, neon glow, futuristic sci-fi visuals, ray-traced reflections, hyper-detailed";
    } else if (style && style.toLowerCase().includes("viral")) {
      styleEnhancement = "TikTok viral trending aesthetic, highly engaging hook, vibrant contrast, ultra high definition";
    }

    // Combine user prompt with advanced style engine keywords
    const finalPrompt = `${prompt} [Visual Style & Engine: ${styleEnhancement}]`;

    const klingApiUrl = 'https://api-singapore.klingai.com/text-to-video/kling-3.0';

    const response = await fetch(klingApiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${KLING_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: finalPrompt,
        settings: {
          resolution: '1080p',
          aspect_ratio: '9:16', // Vertical for Shorts/TikTok/Reels
          duration: 5,
          audio: 'off'
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return res.status(response.status).json({
        error: `Kling API error: ${errorData.message || response.statusText}`
      });
    }

    const data = await response.json();
    const videoUrl = data.video_url || data.output_url || data.url;

    if (!videoUrl) {
      return res.status(500).json({ error: 'Kling AI did not return a video URL.' });
    }

    res.status(200).json({
      task_id: data.task_id,
      video_url: videoUrl,
    });

  } catch (error) {
    console.error('Video generation error:', error);
    res.status(500).json({ error: error.message });
  }
}
