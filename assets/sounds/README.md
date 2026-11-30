# Hydra water notification sound

`hydra_water_drop.wav` is the exact v3 preview approved by the user on 17 October 2026.
It is a 1.25-second, mono, 48 kHz, 16-bit PCM WAV (120,044 bytes).

Source: **Water Drops**, CeoxBlackj, published 13 October 2018.
- Source page: https://opengameart.org/content/water-drops
- Original file: https://opengameart.org/sites/default/files/water%20drops.mp3
- Source license: **CC0 1.0** — https://creativecommons.org/publicdomain/zero/1.0/

Edits: excerpt from 4.40–5.65 seconds, mono downmix, DC offset removal,
level adjustment and short edge fades. No synthesized notes or pitch changes.
The two rejected procedural previews are not included in the app.

The `expo-notifications` config plugin bundles this WAV into native builds.
Reminder content refers to its base filename. Sound revision 1 replaces queued
system-default reminders on upgrade without changing their timing or text.
Android uses a versioned channel because channel sound cannot be changed in place;
existing importance, silence and other notification settings are preserved.

The sound respects notification permissions and system silent/Focus settings.
A new native build is required; sound playback has not been verified on an iPhone.
