# Buildworld sound v0.7
- Original 24-second warm instrumental ambience, transformed into a short 22-second loop by crossfading its seam. MP3 64kbps; quiet playback, no voiceover.
- Generated isolated cue reel cut at detected activity boundaries into select, camera, Zero response, correct, retry and mission-complete cues. MP3 mono 48kbps, short and quiet.
- Unlock on intentional Play/action only; no autoplay at page load. Mute toggled in every header, persists independently of mission state. Pause when document hidden; errors swallowed so sound can't block learning.
- Source WAV and private continuation files are retained in working originals, not deployed. All deployed MP3 files were checked with ffprobe and silence/level measurements; audible character and seam require human headphone QA (this environment did not expose playable audio input).

## 0.9.0
Added Sound-generated artifact save effect (short tactile paper and digital confirmation brief, 1.2s source; MP3 web encoding with tail fade), reduced music and effect levels. Master mute retains prior value; independent persisted music/effects choices underneath it. Reward cues take priority over routine click/character feedback, no queued playback, pause when hidden. Existing track and cues reused; no new voiceover. Decoded and checked durations/levels; subjective audition unavailable in this environment, so include real listening/device QA in pilot.

v0.16.0: ring, glasses, headphones cues are trimmed and level-adjusted excerpts from a generated original SFX clip. Trigger only on explicit gadget open/select actions; honor independent effects/master toggle and reward priority. No new soundtrack. Browser regressions were run muted; listening quality remains a pilot check.
