// Real AI Video Generator using Kling AI API
export async function makeRealVideo(plan, style, say) {
  say(`Generating high-quality ${style} video with Kling AI... (this takes 30-60 seconds)`);

  const prompt = String(plan.script || plan.title || "gaming video").slice(0, 400);

  // Call our Vercel serverless function
  const response = await fetch('/api/generate-video', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt: prompt,
      style: style
    })
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || 'Video generation failed on server.');
  }

  if (!result.video_url) {
    throw new Error('No video URL returned from Kling AI.');
  }

  say("Stunning real AI video generated successfully!");

  return {
    url: result.video_url,
    ext: 'mp4',
    isRealVideo: true
  };
}
