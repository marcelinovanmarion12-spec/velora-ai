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

    // Enhance prompt based on style to make it look 100x better & high quality
    let styleEnhancement = "hyper-realistic, cinematic lighting, 4k resolution, masterpiece, smooth motion";
    
    if (style && style.toLowerCase().includes("gaming")) {
      styleEnhancement = "unreal engine 5 video game footage, ray tracing, 4k gaming graphics, high FPS, immersive dynamic action, cinematic game trailer";
    } else if (style && style.toLowerCase().includes("cinematic")) {
      styleEnhancement = "Hollywood blockbuster movie scene, anamorphic lens, dramatic lighting, photorealistic, 8k, volumetric smoke";
    } else if (style && style.toLowerCase().includes("animation")) {
      styleEnhancement = "high-end 3D Pixar & Disney animation style, vibrant colors, detailed textures, expressive character design";
    } else if (style && style.toLowerCase().includes("digital")) {
      styleEnhancement = "cyberpunk aesthetic, neon glow, futuristic sci-fi visuals, ray-traced reflections, hyper-detailed";
    }

    const enhancedPrompt = `${prompt}, ${styleEnhancement}`;

    const klingApiUrl = 'https://api-singapore.klingai.com/text-to-video/kling-3.0';

    const requestBody = {
      prompt: enhancedPrompt,
      settings: {
        resolution: '1080p',
        aspect_ratio: '9:16', // Perfect for vertical reels/shorts
        duration: 5,
        audio: 'off'
      }
    };

    const response = await fetch(klingApiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${KLING_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return res.status(response.status).json({
        error: `Kling API error: ${errorData.message || response.statusText}`
      });
    }

    const data = await response.json();

    res.status(200).json({
      task_id: data.task_id,
      video_url: data.video_url || data.output_url || data.url,
    });

  } catch (error) {
    console.error('Video generation error:', error);
    res.status(500).json({ error: error.message });
  }
}
