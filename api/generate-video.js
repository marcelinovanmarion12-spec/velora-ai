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
      return res.status(500).json({ error: 'KLING_API_KEY not configured. Please add KLING_API_KEY in Vercel environment variables.' });
    }

    // Dynamic style & game world enhancement
    let qualityModifiers = "photorealistic, 4k, unreal engine 5 render, ray tracing, cinematic camera angles, 60fps game footage, masterpiece";

    if (style && style.toLowerCase().includes("gaming")) {
      qualityModifiers = "authentic video game gameplay footage, next-gen graphics, unreal engine 5, ray-traced reflections, high action camera tracking, ultra-detailed textures, immersive lighting";
    } else if (style && style.toLowerCase().includes("cinematic")) {
      qualityModifiers = "Hollywood blockbuster movie scene, anamorphic lens flare, dramatic film grading, 8k resolution, photorealistic";
    } else if (style && style.toLowerCase().includes("animation")) {
      qualityModifiers = "high-end 3D animated movie style, Pixar quality, vibrant colors, rich character expressions";
    } else if (style && style.toLowerCase().includes("digital")) {
      qualityModifiers = "cyberpunk futuristic aesthetic, neon glowing lights, ray-traced reflections, highly detailed sci-fi environment";
    }

    // Combine user prompt with style modifiers
    const finalPrompt = `${prompt}. Style and Quality: ${qualityModifiers}`;

    const klingApiUrl = 'https://api-singapore.klingai.com/text-to-video/kling-3.0';

    const response = await fetch(klingApiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer `+ KLING_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: finalPrompt,
        settings: {
          resolution: '1080p',
          aspect_ratio: '9:16',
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

    // Check if we got a valid video URL or task ID back
    const videoUrl = data.video_url || data.output_url || data.url;

    if (!videoUrl) {
      return res.status(500).json({ error: 'Kling AI did not return a video URL. Check your API account limits.' });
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
