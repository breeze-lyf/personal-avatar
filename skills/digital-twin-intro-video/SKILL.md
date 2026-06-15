# Digital Twin Intro Video

Use this skill to produce a short introduction video for a digital twin workspace.

## Inputs

- A running local twin system URL.
- A concise voiceover script.
- Screenshots from the real system, preferably showing the workspace, twin list, graph, conversation panel, and any personal lab area.
- Optional generated or API-sourced voice audio.

## Workflow

1. Verify the local app is running and capture real screenshots from the current system.
2. Write a voiceover script that explains who the twin is, what it can do, and what evidence is visible on screen.
3. Generate narration audio with MiniMax T2A when a MiniMax API key is available.
4. Build a 16:9 video from screenshots, title cards, captions, and the narration track.
5. Verify the final MP4 with `ffprobe` and, when possible, extract a preview frame for visual QA.

## Output

- `intro-video.mp4`
- `voiceover.mp3`
- `voiceover-script.md`
- Source screenshots and intermediate frames

## Style

- Keep the tone confident, practical, and demo-ready.
- Use real UI surfaces instead of generic stock visuals.
- Prefer 60-90 seconds.
- Make the first 5 seconds clearly identify the person and the digital twin.
