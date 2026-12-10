// Real AI Video Generator using text-to-video APIs
export async function makeRealVideo(plan, style, say) {
  say(`Generating high-quality ${style} video with Kling AI...`);

  const prompt = String(plan.script || plan.title || "AI video").slice(0, 300);

  try {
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

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Video generation failed');
    }

    const result = await response.json();

    if (!result.video_url) {
      throw new Error('No video URL returned from API');
    }

    say("Stunning real AI video generated successfully!");

    return {
      url: result.video_url,
      ext: 'mp4',
      isRealVideo: true
    };

  } catch (error) {
    console.error('Real video generation error:', error);

    say("Falling back to image-based video generation...");
    const { makeVideo } = await import('./maker.js');
    return makeVideo(plan, style, say);
  }
}
