# 전기과 공지 (비공식)

부산대 전기공학전공 홈페이지(eec.pusan.ac.kr)와 부산대 본부 공지사항의 새 글을 모아 보여 주는 페이지.
화면은 두 가지다. `/` 교육 포털형, `/corp/` 기업 홈페이지형. 데이터 처리(`site/common.js`)는 함께 쓴다.
학교 밖 장학금·과학 공모전은 `external.mjs`가 하루 네 번쯤 드림스폰, 서강대 장학공지, 콘테스트코리아, 링커리어, 올콘, 위비티에서 읽는다.
평일 낮 30분마다 GitHub Actions가 학과 RSS, 본부 공지 목록, 학사일정을 읽어 `site/notices.json`을 갱신하고 GitHub Pages로 배포한다.

주소: https://brightwindow.github.io/ee-notice/
