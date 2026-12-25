# Version Helper for Git

[繁體中文](../../README.md) · [简体中文](../zh-CN/README.md) · [English](../en/README.md) · [日本語](../ja/README.md) · **한국어** · [Deutsch](../de/README.md) · [Español](../es/README.md) · [Français](../fr/README.md) · [Italiano](../it/README.md) · [Português (Brasil)](../pt-BR/README.md) · [Русский](../ru/README.md) · [Tiếng Việt](../vi/README.md) · [ไทย](../th/README.md) · [Bahasa Indonesia](../id/README.md) <!-- languages -->

폴더의 모든 버전을 남겨 두고 언제든지 과거로 돌아갈 수 있습니다. 프로그래밍을 전혀 모르는 사람을 위한 앱으로, 모든 작업을 마우스로 하며 명령어를 입력할 필요가 없습니다.

이제 “최종”, “최종 2”, “진짜 최종”을 따로 저장하지 않아도 됩니다. 잘못 고쳤다면 이전 모습으로 돌아가면 되고, 다른 방법을 시도해도 원래 파일이 엉망이 될 걱정이 없습니다.

## 다운로드

| 내 컴퓨터 | 설치 파일 |
| --- | --- |
| Mac(M1 이상의 Apple 칩, macOS 13 이상) | **[Mac 버전 다운로드](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-mac-arm64.dmg)** (185 MB) |
| Windows 10 또는 11(64비트) | **[Windows 버전 다운로드](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-win-x64.exe)** (153 MB) |

무료로 사용할 수 있고 Git을 따로 설치할 필요도 없습니다. Intel 칩을 쓰는 Mac은 아직 지원하지 않습니다.

화면은 14개 언어로 바꿀 수 있습니다: 繁體中文, 简体中文, English, 日本語, 한국어, Deutsch, Español, Français, Italiano, Português (Brasil), Русский, Tiếng Việt, ไทย, Bahasa Indonesia. 처음 열 때는 컴퓨터의 언어를 따르고, 나중에 “설정”에서 바꿀 수 있습니다.

**처음 사용하시나요?** 설치부터 차례대로 설명하는 [그림 설명서](guide.md)를 따라 해 보세요. [PDF로 다운로드](https://github.com/boatman3132/version-helper-for-git/raw/main/docs/ko/VersionHelper-guide.pdf)하면 인쇄하거나 다른 사람에게 보내기 좋습니다.

> **이 앱은 테스트 버전입니다.** 처음에는 연습용 폴더로 먼저 해 보세요. Windows 버전은 실제 컴퓨터에서 설치와 자동 업데이트가 되는 것을 확인했지만, 다른 기능은 아직 충분히 테스트하지 못했습니다. 문제가 있으면 [알려 주세요](https://github.com/boatman3132/version-helper-for-git/issues).

![기록: 저장한 버전이 모두 여기에 나오며 언제든지 돌아가서 볼 수 있습니다](history.webp)

### Mac에 설치하기

1. 다운로드한 파일을 열고 “Version Helper for Git”을 “응용 프로그램”으로 드래그합니다.
2. “응용 프로그램”에서 엽니다. 앱을 열지 못했다는 메시지가 나오면 <strong>“완료”</strong>를 클릭하세요. “휴지통으로 이동”은 클릭하지 마세요.
3. “시스템 설정”의 “개인정보 보호 및 보안”에서 “보안”까지 아래로 스크롤한 다음 <strong>“그래도 열기”</strong>를 클릭합니다. 다시 물어보면 똑같이 <strong>“그래도 열기”</strong>를 클릭하고 이 Mac의 암호를 입력합니다.

설치할 때마다 처음 한 번 열 때만 이렇게 하면 됩니다.

### Windows에 설치하기

1. 다운로드한 파일을 두 번 클릭하면 자동으로 설치되고 열립니다. 자주 다운로드되지 않는 파일이라고 브라우저가 경고하면 유지를 선택하세요.
2. 파란색 보호 화면이 나오면 <strong>“추가 정보”</strong>를 클릭한 다음 <strong>“실행”</strong>을 클릭합니다.
3. 나중에는 아무 폴더나 마우스 오른쪽 버튼으로 클릭하고 “Version Helper로 열기”를 선택해도 됩니다(Windows 11에서는 “추가 옵션 표시” 안에 있습니다).

일부 Windows 11 컴퓨터에는 스마트 앱 컨트롤(Smart App Control)이 켜져 있습니다. 서명이 없는 소프트웨어를 완전히 차단하며 **“실행”** 버튼도 나오지 않습니다. 이런 컴퓨터에는 아직 설치할 수 없습니다.

### 왜 보안 경고가 나오나요?

Apple과 Microsoft의 개발자 서명을 유료로 받은 소프트웨어만 경고 없이 열립니다. 이 무료 테스트 버전에는 아직 서명이 없습니다. 반드시 이 페이지에서만 다운로드하세요. 모든 코드가 여기에 공개되어 있으니, 걱정된다면 프로그래밍을 아는 친구에게 봐 달라고 할 수 있습니다.

### 업데이트

새 버전이 있으면 앱을 열 때 업데이트할지 물어봅니다. “업데이트”를 클릭하면 자동으로 다운로드해 새 버전으로 바꿉니다. 프로젝트와 설정은 그대로 남습니다. 앞으로 항상 자동으로 업데이트하도록 하거나, “설정”에서 확인하지 않도록 바꿀 수도 있습니다.

0.3.1과 그 이전 버전에는 이 기능이 없습니다. 새 설치 파일을 다운로드해 다시 설치하세요.

## 시작하기

1. 폴더를 선택하거나 드래그해서 넣고 “관리 시작”을 클릭합니다.
2. 파일을 고친 다음 “버전 저장”에서 바뀐 곳을 확인하고, 한 줄로 설명을 쓰고 “이 버전 저장”을 클릭합니다. 처음에는 이름을 물어보며, 나중에 “설정”에서 바꿀 수 있습니다.
3. 과거로 돌아가고 싶다면 “기록”에서 버전을 고르고 “이 버전으로 이동”을 클릭해 그때 모습을 먼저 살펴봅니다. 다 보면 최신 버전으로 돌아갈 수 있습니다. 그때의 내용을 다시 쓰기로 했다면 “이 버전으로 복원”을 클릭하세요.
4. 중요한 버전에는 태그를 달 수 있습니다. 버전이 많아지면 “기록”에서 검색하세요. 태그, 설명, 파일 이름, 날짜, 바뀐 내용으로 찾을 수 있으며 Word, Excel, PDF 안의 글자도 찾습니다.

각 단계의 그림과 브랜치, 되돌리기, 클라우드 백업 사용법은 [설명서](guide.md)에 있습니다.

![버전 저장: 왼쪽은 바뀐 파일, 오른쪽은 바뀐 내용입니다](save.webp)

텍스트, 그림, Word(.docx), Excel(.xlsx), PDF는 어디가 바뀌었는지 바로 볼 수 있습니다. Word와 PDF는 바뀐 글자를 표시하고, Excel은 어느 셀이 무엇에서 무엇으로 바뀌었는지 보여 줍니다.

<img src="guide/excel.webp" width="464" alt="예산.xlsx에서 바뀐 부분. 숙박 단가가 3,600에서 3,200으로 바뀌고 보험 행이 추가되었습니다">

파일은 모두 내 컴퓨터에 남고 앱은 어떤 데이터도 수집하지 않습니다. “클라우드 백업”을 직접 설정했을 때만 지정한 곳으로 내용이 업로드됩니다. 앱은 새 버전이 있는지 GitHub에서 확인하지만 버전 정보만 읽습니다. “설정”에서 끌 수 있습니다.

## 두 가지 모드

왼쪽 아래의 “설정”에서 바꿀 수 있습니다(단축키: Mac은 Command + 쉼표, Windows는 Ctrl + 쉼표). 두 모드는 같은 기록을 사용하므로 언제 바꾸어도 파일에는 영향이 없습니다.

- **간단 모드**(기본값): 자주 쓰는 기능만 있습니다. Git을 몰라도 됩니다.
- **전체 Git 모드**: 간단 모드의 모든 기능에 스테이지, 임시 보관, 리베이스 같은 고급 기능이 더해집니다. 역시 모두 마우스로 합니다.

![설정: 이름을 바꾸고, 모드를 고르고, 새 버전이 있을 때 어떻게 업데이트할지 정합니다](modes.webp)

<details>
<summary>기능 표(Git 용어 포함)</summary>

두 모드에 모두 있는 기능:

| 화면의 표현 | Git 용어 |
| --- | --- |
| 관리 시작(기본 브랜치는 main) | init（主分支為 main） |
| 이 버전 저장(파일을 고를 수 있음) | add + commit |
| 변경 사항 버리기(내용은 먼저 휴지통으로 이동) | restore |
| 마지막 저장 취소 | reset --soft |
| 이 버전으로 이동 | checkout |
| 이 버전으로 복원(새 버전으로 저장하며 기록은 지우지 않음) | restore + commit |
| 브랜치 만들기, 전환, 이름 바꾸기, 삭제 | branch / switch |
| 브랜치 병합, 부분마다 남길 쪽 고르기 | merge |
| 기록 타임라인과 갈래 그림 | log --graph |
| 기록 검색(태그, 설명, 파일 이름, 날짜, 바뀐 내용) | log --grep / -S |
| 예전 파일의 사본 저장 | show |
| 태그 추가, 삭제(동기화하면 클라우드에도 반영) | tag / tag -d |
| 파일 무시 | .gitignore |
| 클라우드 백업, 동기화, 프로젝트 다운로드 | remote / fetch / merge / push / clone |

전체 Git 모드에만 있는 기능:

| 화면의 표현 | Git 용어 |
| --- | --- |
| 스테이지에 추가하고 내리기(파일 전체 또는 일부) | stage / unstage / hunk |
| 마지막 커밋에 합치기 | commit --amend |
| 변경 사항 임시 보관, 다시 꺼내기 | stash |
| 병합 방식 고르기(커밋 하나로 합치기 포함) | merge --no-ff / --ff / --squash |
| 브랜치 리베이스 | rebase |
| 커밋 정리: 설명 바꾸기, 순서 바꾸기, 앞 커밋에 합치기, 제거 | rebase -i |
| 현재 브랜치에 적용 | cherry-pick |
| 이 커밋 되돌리기 | revert |
| 여기로 리셋(세 가지 방식) | reset --soft / --mixed / --hard |
| 페치, 풀, 푸시, 강제 푸시 | fetch / pull / push / push --force-with-lease |
| 여러 원격, 태그 푸시, 원격의 브랜치와 태그 삭제 | remote / push --tags / push --delete |
| 작업 기록(브랜치에서 벗어난 커밋을 되찾을 수 있음) | reflog |
| 줄마다 누가 바꿨는지 보기, 파일 하나의 기록 | blame / log |

포함되지 않은 기능: 서브모듈(submodule), 여러 작업 폴더(worktree), 이분 탐색(bisect), 줄 단위 스테이지, 명령어 입력 창.

</details>

## 문제와 제안

[문제 알리기 페이지](https://github.com/boatman3132/version-helper-for-git/issues)에서 “New issue”를 클릭하고 무엇을 했고 어떤 메시지가 나왔는지 적어 주세요(GitHub 계정이 필요합니다). 화면을 캡처하기 전에 개인적인 내용이 보이지 않는지 확인하세요.

## 라이선스

코드는 [MIT 라이선스](../../LICENSE)이며 누구나 사용하고 고치고 다시 배포할 수 있습니다. 설치 파일에 들어 있는 Git 등의 소프트웨어에는 각각의 라이선스가 있습니다. [타사 소프트웨어 라이선스](../../THIRD-PARTY-NOTICES.md)를 확인하세요.

이 앱은 Git 공식 소프트웨어가 아니며 Git 프로젝트와 관계가 없습니다. Git and the Git logo are either registered trademarks or trademarks of Software Freedom Conservancy, Inc., corporate home of the Git Project, in the United States and/or other countries.

## 개발자용

- `npm install`, `npm start`: 개발 모드(처음 시작할 때 Electron을 자동으로 다운로드합니다)
- `npm test`: 핵심 기능 테스트
- `npm run test:ui`: 실제 창을 마우스로 조작하는 테스트(`APP`을 설정하면 패키징한 앱을 테스트합니다)
- `npm run test:random`: 파일 변경과 기능 실행을 무작위로 반복하며 내용이 사라지거나 동작이 멈추지 않는지 확인합니다
- `npm run docs`: 14개 언어로 설명서를 따라 실제 창을 조작하고, README와 설명서의 그림을 다시 찍고 PDF를 만듭니다. 뒤에 언어 코드를 붙이면 일부만 할 수 있습니다(예: `npm run docs -- en ja`)
- 위의 세 가지 테스트에 `LIKE_WINDOWS=1`을 붙이면 Windows 버전에 들어 있는 Git의 기본값을 사용합니다
- `npm run test:update`: 패키징한 Mac 앱을 실제로 한 번 업데이트합니다(먼저 패키징해야 합니다)
- `npm run build`: 테스트한 다음 Mac과 Windows 버전을 `dist/`에 패키징하고, 양쪽 코드가 같은지 확인하고, 자동 업데이트를 한 번 실행합니다(Apple 칩을 쓰는 Mac이 필요합니다)
- 한 번 시작한 뒤에는 Mac에서 `開啟測試版.command`를 두 번 클릭해 고치면서 테스트할 수 있습니다. 코드가 바뀌면 앱이 스스로 업데이트되고 같은 폴더로 돌아갑니다. 여는 폴더는 실제 폴더이므로 연습용 폴더를 사용하세요

`src/core`는 Git 작업, 검색, 자동 업데이트, `src/main`은 창과 시스템 기능, `src/renderer`는 화면입니다. `src/lang`은 번역으로 언어마다 파일이 하나씩 있으며, 왼쪽이 원문, 오른쪽이 번역입니다. 고친 다음에는 `npm test`로 빠진 것이 없는지 확인하세요. `core`와 `renderer`의 `full.js`는 전체 Git 모드에 더해지는 부분입니다. Mac과 Windows 버전은 모든 코드를 함께 씁니다.
