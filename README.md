# NOWHERE · 다섯 그림을 걷는 여울

[첫 나루로 가기](https://hapre0701.github.io/nowhere-demo/)　 [트레일러](https://hapre0701.github.io/nowhere-demo/#trailer)　 [Windows 64비트 데모](https://github.com/hapre0701/nowhere-demo/releases/download/v0.5.4/NOWHERE_Windows.zip)

아직 마르지 않은 먹 한 방울이 다섯 그림 속으로 걸어갑니다. 뗏목에 등불을 모으고, 하늘을 나는 고래를 만나고, 흰 순록과 얼어붙은 호수를 가로지르세요.

## 데모 0.5.4

서리꽃 호수에서 `M`으로 큰 지도를 열어 큰 나무 오른쪽의 눈토끼 마당을 찾아보세요. `E`로 눈덩이를 잡고 눈송이를 따라 굴리면 동백, 솔잎, 유자가 차례로 깨어납니다. [등장인물](https://hapre0701.github.io/nowhere-demo/#friends)에서 세 친구와 여울의 새로 다듬은 옷을 돌려 볼 수 있습니다.

ZIP을 전부 풀고 같은 폴더에 NOWHERE.exe와 NOWHERE.pck가 있는지 확인한 뒤 NOWHERE.exe를 실행하세요. 자세한 조작법은 PLAY.txt에 있습니다. 기존 여정이 있다면 ‘이어서’를 선택하세요.

[버전 기록과 다운로드](https://github.com/hapre0701/nowhere-demo/releases/tag/v0.5.4)　·　ZIP 172,747,611 bytes

SHA-256　`9ef309f63cb3fb1dba38836ce2b762f7530d08fd5e73ddcddb944a8042e4e99c`

이 저장소에는 데모 홈페이지와 게임에서 직접 촬영한 영상, 인물 도감이 들어 있습니다. 음원과 엔진의 출처는 데모에 동봉했습니다. 웹 글꼴은 [Cormorant](type/OFL-Cormorant.txt)와 [Noto Serif KR](type/OFL-NotoSerifKR.txt)을 사용합니다.

제작　하르페　·　디스코드 `harpe__`

## 홈페이지

걸은 자리가 그림이 되는 작은 놀이터입니다. 빈 종이에 먹 한 방울을 떨어뜨리면 새벽 나루가 열리고, 아래로 걸으면 여울이 선을 긋고, 큰 나무의 잎을 고르면 그 그림 속으로 건너갑니다.

| 조작 | 하는 일 |
|---|---|
| 스크롤 · `↑` `↓` | 다음 장면까지 걷기 |
| `←` `→` · `1`–`5` | 세계 바꾸기 · 그 세계로 건너가기 |
| 끌기 · 누르기 | 물결, 먹다리, 바람, 물방울, 우산, 스케이트 |
| `M` | 소리 켜고 끄기 |

빌드 과정 없이 그대로 열리는 정적 페이지입니다. 로컬에서 볼 때는 이 폴더에서 정적 서버(예: `npx serve`)를 띄우세요.

- `index.html` · `style.css` · `walk.css` — 뼈대와 모양
- `js/main.js` — 시작점. `gate`(빈 종이) · `water`(물결) · `story`(걷기) · `tree`(큰 나무) · `lands`+`toys`(다섯 그림과 손놀이) · `cast`(길동무) · `card`(엽서) · `sound`(음악과 합성 효과음)
- `media/tree/` 다섯 세계의 큰 나무(게임 안에서 같은 자리에서 찍은 8초 반복 영상. 가로 `*.mp4`, 작은 화면 `*-s.mp4`, 세로 `*-p.mp4`와 첫 장 `*.webp`) · `media/yeoul/` 여울 24방향 그림 · `media/*.mp3` 다섯 세계의 주제곡 · `media/*-s.mp4` 작은 화면용 영상

움직임 줄이기를 켠 기기에서는 스크롤 무대와 전환 효과 없이 평범한 쪽으로 보입니다. 방문 기록(걸은 세계, 밝힌 빛, 책갈피, 소리 설정)은 이 브라우저의 localStorage에만 남습니다.
