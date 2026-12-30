# 전기과 공지 (비공식)

부산대 전기공학전공 홈페이지(eec.pusan.ac.kr)와 부산대 본부 공지사항의 새 글을 모아 보여 주는 페이지.
화면은 두 가지다. `/` 교육 포털형, `/corp/` 기업 홈페이지형. 데이터 처리(`site/common.js`)는 함께 쓴다.
학교 밖 공고는 `crawl.mjs`가 따로 읽어 `site/external.json`에 저장한다. 장학재단 실시간 목록과 공모전 사이트는 3시간마다, 전국 장학금 전체 목록과 `boards.json`의 게시판은 하루 한 번.
평일 낮 10분마다(밤과 주말은 한 시간마다) GitHub Actions가 학과 RSS, 본부 공지 목록, 학사일정을 읽어 `site/notices.json`을 갱신하고 GitHub Pages로 배포한다.

주소: https://brightwindow.github.io/ee-notice/
