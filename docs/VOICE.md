# 목소리 (31문장)

- 문장은 `js/lines.js` 한 곳에 있어요. 녹음은 `assets/voice/<id>.mp3`, 목록은 `assets/voice/index.json`. 목록에 없으면 기기 음성으로 읽어요.
- 지금 녹음은 MeloTTS 한국어(MIT)로 만들었어요. speed 1.05, 앞뒤 무음 자르기, loudnorm -16, mono 64k.
- 문장을 고치면 그 문장의 녹음도 다시 만들거나, 만들 때까지 목록에서 빼 두세요 (글자와 소리가 달라지지 않게).
