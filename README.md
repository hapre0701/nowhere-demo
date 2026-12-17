# NOWHERE · 여울이 걸어온 길

[첫 나루로 가기](https://hapre0701.github.io/nowhere-demo/)　 [공식 트레일러](https://hapre0701.github.io/nowhere-demo/#trailer)　 [플레이 하이라이트](https://hapre0701.github.io/nowhere-demo/#play)　 [Windows 데모 받기](https://github.com/hapre0701/nowhere-demo/releases/download/v0.10.1/NOWHERE_Windows.zip)

아직 마르지 않은 먹 한 방울, 여울과 함께하는 싱글 플레이 탐험 어드벤처입니다. 첫 나루에서 뗏목을 젓고, 풍차 사이로 솟는 바람을 타 보세요. 어쩌면 길을 잘못 든 덕분에 처음 보는 풍경을 만날지도 몰라요.

## 데모 0.10.1

다섯 번째 나무 너머, 달빛이 비치는 마을과 축제의 풍경을 새로 다듬었어요. 물가를 따라 걷다 보면 꽃담에 앉은 까치와 매화, 불빛이 번지는 창호를 만날 수 있어요.

[여정 수첩](https://hapre0701.github.io/nowhere-demo/#paths)에는 여운골에서 서리꽃 호수까지, 처음 다섯 세계의 지도를 펼쳐 두었어요. 영상에 나온 다른 풍경도 궁금하다면 서리꽃 호수에 첫눈이 내린 뒤 큰 나무를 다시 찾아가 보세요.

- **걷기**　WASD로 걷고 Space로 뛰어요. 공중에서 한 번 더 뛰거나 길게 눌러 활공할 수 있어요. 가까이 다가가 E로 말을 걸어요.
- **풍경첩**　홈페이지 수첩에서 사진 모서리를 누르면 [한 장씩 크게 감상](https://hapre0701.github.io/nowhere-demo/#scene/oil/c)하거나 그 장면의 주소를 복사할 수 있어요.
- **길 찾기**　M으로 지도를 열고 본길과 곁길을 살펴보세요. 목적지를 찍고 돌아와 Q를 누르면 길을 가리켜요. Esc로 여정 수첩과 옷장을 엽니다.
- **길동무**　우산 골목에서 비를 만난 새끼 오리에게 우산을 기울여 주세요. 눈토끼 동백, 솔잎, 유자와 [오리 가족](https://hapre0701.github.io/nowhere-demo/#friends)도 도감에서 만날 수 있어요.

### Windows 64비트에서 시작하기

[버전 기록과 ZIP 파일](https://github.com/hapre0701/nowhere-demo/releases/tag/v0.10.1)　·　약 481 MB　·　코드 서명이 없는 개발 중인 데모입니다.

새 폴더에 압축을 모두 풀고 **NOWHERE.exe**를 실행하세요. NOWHERE.pck는 바로 옆에 두세요. Godot을 따로 설치할 필요가 없습니다. 첫 실행은 셰이더 준비로 잠시 걸릴 수 있습니다. 같은 PC에 저장된 여정은 자동으로 이어집니다. **처음부터**를 고르고 초기화를 확인하면 저장된 여정이 지워집니다.

자세한 조작법은 PLAY.txt, 소리 출처는 SOUND.md, 엔진과 라이브러리 정보는 GODOT.txt에 있습니다.

SHA-256　`d23cdb8549c620129fd48cea5a217475e9d9789f81e2054b4f19115e92f20b9e`

## 홈페이지

종이를 눌러 먹 한 방울을 떨어뜨리면 새벽 나루가 열립니다. 여울이 그어 가는 선을 따라 큰 나무를 만나고 잎을 골라 건너가세요. 오늘 걸은 길을 엽서로 간직할 수 있어요.

| 조작 | 홈페이지에서 하는 일 |
| --- | --- |
| 스크롤 · ↑ ↓ | 다음 장면까지 걷기 |
| ← → · 1–5 | 다섯 세계나 여정 수첩에서 장 바꾸기 |
| 끌기 · 누르기 | 물결, 먹다리, 바람, 물방울, 우산, 스케이트와 놀기 |
| M | 홈페이지 소리 켜고 끄기 |
| Esc | 영상관이나 펼쳐 둔 창 닫기 |

이 저장소에는 정적 홈페이지와 게임에서 촬영한 영상, 도감, 지도를 담았습니다. 이 폴더에서 정적 HTTP 서버를 띄워 로컬로 확인할 수 있습니다. 웹 글꼴은 [Cormorant](type/OFL-Cormorant.txt)와 [Noto Serif KR](type/OFL-NotoSerifKR.txt)입니다. [웹 효과음의 원본](media/sounds.txt)은 CC0로 배포된 녹음입니다.

- `index.html`, `style.css`, `walk.css`, `notebook.css`, `paper.css`는 화면 구조와 반응형 스타일을 맡습니다.
- `js/main.js`가 시작점입니다. `lands`와 `toys`는 다섯 풍경, `notebook`은 지도와 장면 연결, `cast`는 입체 도감, `card`는 엽서를 담당합니다.
- 움직임 줄이기를 켜면 스크롤에 맞춘 연출을 줄입니다. 방문 기록, 책갈피와 소리 설정은 이 브라우저에 보관합니다.

제작　하르페　·　디스코드 `harpe__`
