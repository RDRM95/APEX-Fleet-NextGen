# Audio

All sounds, including the music and reflection impulse, are generated locally. The first user gesture enables Web Audio. The field outside the hull represents a sensor feed. Each event gets a stereo position relative to the camera, with gain and high frequencies falling off at distance and behind the listener. A close pass can sweep between channels. These effects use perceptual timing for playability.

The bridge muffles the external feed. Impacts on the ship you occupy use the interior mix. The drive responds to actual speed, and the ventilation, console sounds and a warning below 28% hull share the room. A separate, dry channel carries control feedback.

## Implementation

- [Event selection](../src/sound.ts) gives priority to the occupied ship, then scores nearby events by distance, size and type. Per-type cooldowns and a four-event burst allowance replenished at 14 per real second limit overload during accelerated simulation. The score, interior and user interface have independent scheduling.
- [Synthesis](../src/sound/synth.ts) combines phase-continuous sweeps, frequency modulation, filtered turbulence and pitched resonances. It caches short instruments for reuse. Small variations in pitch use a random stream separate from the simulation.
- [The mix](../src/sound/mix.ts) sends part of the field, interior and score through a shared stereo convolution tail with separate early reflections for each channel. Dynamics compression precedes the master gain.
- [The original score](../src/sound/score.ts) runs on the audio clock at 72 beats per minute. An eight-bar progression in F-sharp minor supports detuned sustained voices and a glass melody. The next pass drops the melody an octave. Heavy action brings up a 3+2+2 pulse and softens the sustained voices. Pausing fades the battle and drive, leaving the music quieter.

## Reproduce the audio checks

From the repository root, after installing the development dependencies, run `node scripts/audio-check.mjs`. The script uses `CHROMIUM_PATH` if set, the system Chromium at `/usr/bin/chromium` when available, or Playwright's Chromium. Run `npx playwright install chromium` if needed.

Headless Chromium 156.0.8078.79 passed the checks for 14 instruments, ten stereo scenes, and two gesture activations separated by disposal. The script meters the actual rendered channels. It checks stereo direction after camera rotation, a near pass, mute, and finite levels within full scale.

One scene feeds ten seconds of events from the live simulation to the audio engine, first following a flagship and then switching to bridge sound. It uses 192 ships in Sol with the APEX timeline and seed 47.

In the ten-second stress scene, 4,096 synthetic event candidates arrived every 100 ms, or 409,600 in total. The mixer started 144 short sounds including console cues. At 44.1 kHz stereo and full volume, the maximum absolute sample was 0.669 on a scale of 0 to 1, with channel RMS levels of 0.182 and 0.171. The muted scene returned all zeroes.

The stress scene measures audio selection and output headroom using an offline audio clock. It does not measure gameplay frame rate, physical sound-device latency or speaker quality. The mix was checked numerically without a listening session.
