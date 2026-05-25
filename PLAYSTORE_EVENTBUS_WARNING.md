# Tom tat canh bao Play Console ve EventBus

## Loi

Google Play Console canh bao ban Android release cua app dang chua SDK `org.greenrobot:eventbus:3.2.0`.

## Nguyen nhan

- Ban phat hanh bi anh huong la `versionCode 4`.
- Dependency `org.greenrobot:eventbus:3.2.0` duoc keo vao app thong qua `@notifee/react-native`.
- Trong module Android cua Notifee hien tai co khai bao truc tiep EventBus 3.2.0.

## Huong giai quyet

1. Uu tien nang cap `@notifee/react-native` len ban moi hon va kiem tra lai dependency tree.
2. Neu chua nang cap Notifee ngay duoc, ep Gradle dung `org.greenrobot:eventbus:3.3.1` thay cho `3.2.0`.
3. Build lai AAB release va upload len Play Console de quet lai canh bao.

## Ghi chu

Day la canh bao ky thuat/chat luong SDK trong ban build, khong phai loi ky app hay `targetSdkVersion`.
