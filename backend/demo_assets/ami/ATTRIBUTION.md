# AMI Meeting Corpus Demo Excerpts

These files are excerpts from the **AMI Meeting Corpus**, created by the
**AMI Consortium / University of Edinburgh** and licensed under
**Creative Commons Attribution 4.0 International (CC BY 4.0)**:
<https://creativecommons.org/licenses/by/4.0/>

The application is not affiliated with or endorsed by the AMI Consortium or the
University of Edinburgh.

## Recording A

- Source meeting: `IN1014`
- Original signal: `IN1014.Mix-Headset.wav`
- Original URL:
  <https://groups.inf.ed.ac.uk/ami/AMICorpusMirror/amicorpus/HeadsetAudio/IN1014.Mix-Headset.wav>
- Excerpt: `1050.22` to `1112.23` seconds (`62.01` seconds)
- Stored file: `IN1014_1050.22-1112.23.wav`
- Audio: 16 kHz, mono, 16-bit PCM WAV, cropped with FFmpeg without changing the
  sample rate or channel layout

## Recording B

- Source meeting: `EN2009d`
- Original signal: `EN2009d.Mix-Headset.wav`
- Original URL:
  <https://groups.inf.ed.ac.uk/ami/AMICorpusMirror/amicorpus/HeadsetAudio/EN2009d.Mix-Headset.wav>
- Excerpt: `4941.96` to `4965.24` seconds (`23.28` seconds)
- Stored file: `EN2009d_4941.96-4965.24.wav`
- Audio: 16 kHz, mono, 16-bit PCM WAV, cropped with FFmpeg without changing the
  sample rate or channel layout

## Transcripts

- `IN1014_provider.json`:
  <https://whisperx.app/samples/whisperx/human-solo/provider.json>
- `EN2009d_provider.json`:
  <https://whisperx.app/samples/whisperx/human-conversation/provider.json>

These are **automatic speech recognition output**, not manually verified
transcripts. They may contain recognition errors. The importer preserves the
supplied words, speaker labels and timestamps, rounding sub-second timestamps to
the existing whole-second schema. `EN2009d_provider.json` contains context beyond
the 23.28-second crop; only the five segments that begin inside the crop are
imported.

No additional dialogue, participants, decisions, summaries or action items were
invented.

## Re-creating the excerpts

The importer uses the cached excerpt files in this directory so it works without
network access. With FFmpeg available, the excerpts can be regenerated from the
original WAV files with:

```powershell
ffmpeg -y -i IN1014.Mix-Headset.wav -ss 1050.22 -t 62.01 -c:a pcm_s16le IN1014_1050.22-1112.23.wav
ffmpeg -y -i EN2009d.Mix-Headset.wav -ss 4941.96 -t 23.28 -c:a pcm_s16le EN2009d_4941.96-4965.24.wav
```

The upstream AMI mirror can return intermittent `503` responses; retry the
download and range requests. The excerpts above were produced from the original
files after verifying the source WAV headers and durations.
