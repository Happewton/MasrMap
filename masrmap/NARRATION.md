# Narration audio options

No narration audio has been downloaded or integrated yet. The current narrator
still uses the device speech engine, with music ducking and the existing
Arabic male/female preference.

## Recommended production path: prerecorded neural audio

**Azure AI Speech** is the clearest official option for Egyptian Arabic:

- Microsoft's language-support catalogue lists `ar-EG-SalmaNeural` (female) and
  `ar-EG-ShakirNeural` (male), plus an Egyptian multilingual voice.
- The current Azure pricing page lists **Neural Text to Speech: 0.5 million
  characters free per month** on the Free (F0) tier. Quotas and prices can
  change, so verify them before generating the full script.
- An Azure account and API key are required for generation. Generate the audio
  ahead of time, then bundle the MP3/OGG files in the app; do **not** put an
  API key in the APK or make playback depend on a network request.
- Review Azure's current commercial terms and the voice/output licence before
  publishing.

Sources:
- https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/
- https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=stt-tts

## Easy audition option (not a production dependency)

The `edge-tts` README demonstrates the Egyptian voice directly:

```bash
edge-tts --voice ar-EG-SalmaNeural --text "مرحبا كيف حالك؟" --write-media hello.mp3
```

Source: https://github.com/rany2/edge-tts

This is convenient for hearing a narrator quickly, but it uses Microsoft
Edge's **online** service through an unofficial wrapper. It is suitable for
auditioning, not for an unreviewed runtime or commercial distribution path.

## Fully offline / open-source options

- **Piper 1 (OHF-Voice/piper1-gpl)** is a fast local neural TTS engine. Its
  voice catalogue includes English and Arabic **Jordanian** (`ar_JO`), not a
  specifically Egyptian voice. Its commercial-use document currently lists
  `ar_JO-clartts-medium` as CC BY 4.0; check the model card and licence for the
  exact downloaded version.
  - https://github.com/OHF-Voice/piper1-gpl
  - https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/VOICES.md
  - https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md
- **Sherpa ONNX** supports local text-to-speech and provides Android TTS
  packages. Its `tts-models` release includes `nabra-82m-arabic-int8` and
  several `ar_JO` Piper models. Test the Arabic dialect and review each
  model's licence before choosing it for Egyptian narration.
  - https://github.com/k2-fsa/sherpa-onnx
  - https://k2-fsa.github.io/sherpa/onnx/tts/apk-engine.html
  - https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models

## Integration plan when audio is supplied

1. Generate one file per narrative ID and language from `campaign-data.js`.
2. Add a manifest such as `assets/narration/manifest.json` mapping IDs to files.
3. Play the file through the existing music-ducking path, with device TTS as
   the fallback when a file is missing or playback fails.
4. Keep the procedural regional music and effects; they do not need external
   audio assets.
