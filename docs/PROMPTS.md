# 삐뽀! 신호등 건너기 — 그림 프롬프트 (15장)

15장 모두 들어와서 게임에 쓰고 있어요(2026-12-23). 원본 PNG는 `art/src/`에 있고, 게임은 `python3 tools/prep-art.py`가 만든 webp(`assets/`)를 써요. 다시 그릴 때는 아래 경로에 올리면 Claude가 `art/src/`로 옮기고 다시 만들어요.
작업 순서는 `docs/CODEX.md`.

| # | 그림 | 저장 경로 | 크기 | 게임에서 |
|---|---|---|---|---|
| 1 | 너구리 지킴이 6자세 | `assets/sprites/guard.png` | 1536×1024 | 건너편에서 동작을 보여 주고 하이파이브 |
| 2 | 자동차 6대 | `assets/sprites/cars.png` | 1536×1024 | 지나가다 끼익! 멈추는 차 |
| 3 | 긴급차·자전거 | `assets/sprites/trucks.png` | 1536×1024 | 삐뽀삐뽀 구급차·소방차, 자전거 |
| 4 | 토끼(빨강) 뒷모습 | `assets/sprites/rabbit.png` | 1536×1024 | 1번 가족 |
| 5 | 곰(파랑) 뒷모습 | `assets/sprites/bear.png` | 1536×1024 | 2번 가족 |
| 6 | 고양이(노랑) 뒷모습 | `assets/sprites/cat.png` | 1536×1024 | 3번 가족 |
| 7 | 강아지(초록) 뒷모습 | `assets/sprites/dog.png` | 1536×1024 | 4번 가족 |
| 8 | 새·도장 | `assets/sprites/props.png` | 1536×1024 | 가만히 있으면 앉는 새, 안전 도장 3개 |
| 9 | 우리 동네 골목 | `assets/bg/alley.png` | 1536×1024 | 1번째 건널목 + 첫 화면 |
| 10 | 시장 앞 | `assets/bg/market.png` | 1536×1024 | 2번째 |
| 11 | 병원 앞 큰길 | `assets/bg/hospital.png` | 1536×1024 | 3번째 (구급차) |
| 12 | 비 오는 학교 앞 | `assets/bg/school.png` | 1536×1024 | 4번째 (자전거) |
| 13 | 밤, 소방서 앞 | `assets/bg/fire.png` | 1536×1024 | 5번째 (소방차) |
| 14 | 놀이터 | `assets/bg/playground.png` | 1536×1024 | 도착! |
| 15 | 앱 아이콘 | `assets/icon/icon.png` | 1024×1024 | 무브잼 게임팩·홈 화면 |

1번부터 순서대로. 2~8번·15번은 1번을, 10~14번은 9번을 참고 이미지로 함께 넣어 같은 그림체로 맞춰요.

## 게임이 그림을 쓰는 방식 (그릴 때 꼭 지킬 것)

- 1~8번 시트는 **가로 3칸 × 세로 2줄**, 같은 크기의 칸 6개(각 512×512). 게임이 칸마다 그림이 있는 곳만 잘라 씀 → **칸 밖으로 나가거나 옆 칸과 닿으면 안 됨**
- 칸 순서는 윗줄 왼쪽→오른쪽, 아랫줄 왼쪽→오른쪽 (①②③ / ④⑤⑥). 비우라는 칸은 완전히 비움
- 투명 배경 PNG (안 되면 아주 깨끗한 흰색 단색). 바닥 그림자 없음
- **한 시트 안에서는 캐릭터 크기가 모두 같아야** 해요. 자세가 바뀔 때 커졌다 작아졌다 하면 안 됨
- **자동차는 모두 옆모습, 오른쪽을 봄.** 왼쪽으로 가는 차는 게임이 뒤집어 씀 → **글자·숫자 금지** (뒤집히면 거꾸로 보임)
- **4~7번 가족은 뒷모습이고 팔이 없음.** 팔은 ⑥번 칸에 따로 한 개만 그림. 게임이 그 팔을 양쪽 어깨에 붙여서, 카메라 앞 사람이 움직이는 대로 돌려요
- 배경은 **맨 아래 5%가 건너편 보도와 맞닿는 땅**. 도로·횡단보도·신호등은 게임이 그리니까 그리지 않음

## 공통 스타일 (모든 그림 앞에 붙이기)

```
Bright, cheerful children's picture-book game illustration, clean vector-like shapes with soft cel shading, thick but soft dark-navy outlines, saturated friendly colors (red, yellow, green, blue, orange; avoid purple and pink gradients), simple and readable from across a living room, for ages 3–7, high polish like a premium family console game. No text, no letters, no numbers, no logos, no watermark. Not resembling any existing cartoon, game or brand character. Never draw a red cross on white.
```

## 시트 공통 (1~8번 앞에, 공통 스타일 다음으로)

```
A sprite sheet on a pure transparent (or plain flat white) background, an exact grid of 3 columns × 2 rows of equal 512×512 cells. One object per cell, centered, fully inside its cell with clear margin, never touching neighbouring cells. No ground shadows, no scenery, no grid lines.
```

## 1. 너구리 지킴이 — `assets/sprites/guard.png`

```
The same character in all six cells: a round friendly raccoon-dog crossing guard, front view, full body, standing on two feet, wearing a blue cap with a small yellow badge, a lime-yellow reflective safety vest with orange stripes, white sleeves and dark navy boots, fluffy striped tail. Identical size, feet at the same height in every cell (character about 80% of cell height).
Cell order: ① standing and smiling, holding a small yellow triangular flag up in the hand on the viewer's right; ② "stop" pose: both arms stretched out to the sides, palms facing the viewer, calm serious face; ③ one arm raised straight up high (viewer's right side), big smile; ④ head and eyes turned to the viewer's LEFT, the arm on the viewer's left pointing left; ⑤ head and eyes turned to the viewer's RIGHT, the arm on the viewer's right pointing right; ⑥ both hands raised up with open palms toward the viewer ready for a high five, laughing with closed happy eyes.
```

## 2. 자동차 — `assets/sprites/cars.png`

```
Six cute chunky toy-like vehicles, exact side view, all facing RIGHT, wheels resting on the same baseline, each filling about 88% of the cell width. Each has a friendly animal driver visible through the front side window near the right end.
Cell order: ① red small family car, cat driver; ② orange taxi with a blank white roof light, dog driver; ③ blue small pickup truck carrying oranges and vegetables, bear driver; ④ green town bus with animal passengers in the windows; ⑤ yellow kindergarten school bus with little animal children in the windows; ⑥ mint ice-cream van with a striped awning and an ice cream cone on the roof, rabbit driver.
```

## 3. 긴급차·자전거 — `assets/sprites/trucks.png`

```
Cute chunky toy-like vehicles, exact side view, all facing RIGHT, wheels on the same baseline, each filling about 88% of the cell width (bicycle and scooter about 65%).
Cell order: ① white ambulance with a wide orange stripe and a thin yellow stripe, blue-and-red light bar on the roof (NO cross symbol of any kind, no letters), rabbit driver in a uniform; ② bright red fire engine with a silver ladder on top, hoses and shutters on the side, blue-and-red light bar, dog driver with a firefighter helmet; ③ completely empty; ④ a squirrel wearing a blue helmet and green shirt riding a red bicycle; ⑤ a bear wearing a helmet riding a red delivery scooter with a box; ⑥ completely empty.
```

## 4~7. 가족 뒷모습 — 공통 (4~7번 프롬프트 앞에 붙이기)

```
A paper-puppet style character sheet. One small cute animal child seen exactly from BEHIND (we see the back of the head and the backpack, never the face, except in cells 4 and 5), full body, standing on two feet, wearing a yellow round safety hat, a raincoat-style coat, a small cream-colored backpack, short navy trousers and boots. IMPORTANT: cells 1–5 show the body WITHOUT ANY ARMS (smooth rounded shoulders, no sleeves), because the arms are attached separately. Same size and same feet height in cells 1–5 (about 85% of cell height).
Cell order: ① standing still, back view; ② walking in place, back view, LEFT foot lifted; ③ walking in place, back view, RIGHT foot lifted; ④ back view with the head turned to the LEFT so we see its left-facing profile (cheek, one eye, muzzle); ⑤ back view with the head turned to the RIGHT so we see its right-facing profile; ⑥ ONE single separate arm only: a straight sleeve in the coat color hanging vertically, rounded shoulder at the top, the animal's paw at the bottom, about 60% of the cell height.
```

### 4. 토끼 — `assets/sprites/rabbit.png`
```
Animal: a cream-white rabbit with two tall ears coming out above the yellow hat and a round fluffy tail. Coat and boots: coral red.
```
### 5. 곰 — `assets/sprites/bear.png`
```
Animal: a honey-brown bear with small round ears at the sides of the yellow hat and a tiny tail. Coat and boots: bright blue.
```
### 6. 고양이 — `assets/sprites/cat.png`
```
Animal: an orange tabby cat with pointed ears at the sides of the yellow hat and a long curved tail. Coat and boots: sunny amber-yellow.
```
### 7. 강아지 — `assets/sprites/dog.png`
```
Animal: a light-tan puppy with floppy brown ears hanging from under the yellow hat and a short raised tail. Coat and boots: fresh green.
```

## 8. 새·도장 — `assets/sprites/props.png`

```
Six bold objects, readable when small.
Cell order: ① a tiny round sky-blue bird with a white belly, side view facing right, wings folded, standing; ② a round red rubber-stamp badge with a white ring and a big white open palm ("stop") in the center; ③ a round green rubber-stamp badge with a white ring and a simple white child silhouette raising one arm high; ④ a round blue rubber-stamp badge with a white ring and two big white eyes looking sideways with small arrows left and right; ⑤ completely empty; ⑥ completely empty.
```

## 9~14. 배경 — 공통 (9~14번 프롬프트 앞에 붙이기)

```
A full-bleed wide landscape background, 1536×1024, straight-on front view of the opposite side of a street, seen by a small child waiting to cross. A row of buildings stands on a flat ground line at the very bottom: the bottom 5% is a plain strip of ground, buildings are small and low: even the tallest roof reaches at most 38% of the image height, and the whole upper 60% is open sky with only soft details. Do NOT draw any road, crosswalk, traffic light, cars, people or animals. Shop signs are blank or show only simple picture symbols. Keep the center third simpler than the sides.
```

### 9. 우리 동네 골목 — `assets/bg/alley.png`
```
A sunny cozy neighborhood: low houses with colorful tiled roofs, a small bakery with a red-and-white awning in the middle, potted plants, two round trees, clear blue sky.
```
### 10. 시장 앞 — `assets/bg/market.png`
```
A lively traditional Korean market front in warm late-morning light: five small shops side by side with striped awnings, crates of fruit and vegetables, a steaming snack stall, flower buckets, strings of small colorful flags.
```
### 11. 병원 앞 큰길 — `assets/bg/hospital.png`
```
A wide clean avenue front: a big friendly white-and-blue hospital building with large windows in the middle (symbol: a green heart, NO cross), a small pharmacy with a green awning at the right, round street trees, bright blue sky.
```
### 12. 비 오는 학교 앞 — `assets/bg/school.png`
```
A soft rainy day: a warm cream-and-orange elementary school with a round wall clock in the middle, a green school gate, wet trees, gentle grey-blue clouds, a few raindrops and a small rainbow far away. Cozy, not gloomy.
```
### 13. 밤, 소방서 앞 — `assets/bg/fire.png`
```
A friendly night (bright enough for kids, not scary): deep navy-blue sky with many stars and a crescent moon, a red-brick fire station with three big glowing garage doors in the middle, small houses with warm yellow windows on both sides, warm street lamps.
```
### 14. 놀이터 — `assets/bg/playground.png`
```
A joyful sunny playground: a red-and-yellow tower with a big blue slide in the left-center, a green swing set with two empty yellow seats in the right-center, a sandbox, round trees at both edges, green lawn, a clear blue sky with a few fluffy clouds.
```

## 15. 앱 아이콘 — `assets/icon/icon.png` (1024×1024)

```
A square app icon, full-bleed, no rounded corners drawn. A cute white rabbit child with a yellow safety hat and a coral-red coat, front view, waist up, raising one arm straight up with a big smile, in the center-left; right behind on the right a big friendly navy traffic light with a glowing green lamp at the bottom and an unlit red lamp at the top (no figures inside the lamps). Behind them, white crosswalk stripes on a grey road under a bright sky-blue background. Bold, simple, readable at small sizes. Keep all important shapes inside the central 80%.
```
