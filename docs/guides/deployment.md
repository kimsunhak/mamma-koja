# 배포와 운영

앱은 Vercel 에서 실행하고 기록은 Supabase(Postgres)에, 앨범 사진은 Supabase Storage 에 저장해요.

## 인터넷에 올리기

카카오와 Vercel 계정이 필요해요. 아래의 `<주소>` 는 Vercel 이 정해 주는 `https://<프로젝트 이름>.vercel.app` 이에요.

1. **Vercel 프로젝트**: 이 GitHub 저장소를 가져오고 Root Directory 를 `apps/mamma-koja` 로 정해요. 데이터베이스 주소가 아직 없어서 첫 배포는 실패해요. 3번까지 마치고 다시 배포하면 돼요.
2. **데이터베이스**: Vercel 의 [Supabase](https://vercel.com/marketplace/supabase) 에서 무료 데이터베이스를 서울(`ap-northeast-2`)에 만들고 이 프로젝트의 Production 에 연결해요. 지역은 나중에 바꿀 수 없어요. 연결할 때 Connection Name 은 비워 둬요. 넣으면 환경 변수 이름이 바뀌어요. 앱은 `POSTGRES_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` 라는 이름만 읽어요. `SUPABASE_SECRET_KEY` 로는 모든 사진을 읽고 지울 수 있으니 다른 곳에 적지 않아요.
3. **카카오 디벨로퍼스**: 앱을 만들고 아래처럼 설정해요. 메뉴 위치는 [카카오 로그인 설정 문서](https://developers.kakao.com/docs/latest/ko/kakaologin/prerequisite)에서 확인해요.
   - [비즈 앱](https://developers.kakao.com/docs/latest/ko/app-setting/app)으로 전환해요. 이메일을 받으려면 필요해요. 사업자등록번호가 없으면 개인 개발자 비즈 앱으로 전환해요.
   - 카카오 로그인과 OpenID Connect 를 켜요.
   - 동의항목에서 닉네임과 카카오계정 이메일을 필수 동의로 설정해요.
   - REST API 키의 리다이렉트 URI 에 `<주소>/api/auth/kakao/callback` 을 넣어요.
   - REST API 키와 클라이언트 시크릿을 Vercel 프로젝트의 Production 환경 변수 `KAKAO_REST_API_KEY` 와 `KAKAO_CLIENT_SECRET` 에, 앱 주소를 `APP_ORIGIN=<주소>` 로 넣고 다시 배포해요. 이때 테이블과 사진 저장 공간이 만들어져요.
4. **첫 가족 만들기**: 이 저장소에서 `apps/mamma-koja/.env.production.local` 파일을 만들고 Vercel 환경 변수에 있는 값을 `POSTGRES_URL="<값>"` 으로, 앱 주소를 `APP_ORIGIN=<주소>` 로 적어요. 이 파일은 git 에 올라가지 않아요. 아래 명령은 링크를 보여줘요. 그 링크를 열고 로그인하면 첫 가족을 만들고 앱 관리자가 돼요.

   ```sh
   pnpm --filter @mamma-koja/mamma-koja invite:first-family
   ```

5. **기존 기록 옮기기**: 집 Mac 에서 쓰던 `data/mamma-koja.db` 가 있으면 가족을 만든 뒤, 아기를 추가하기 전에 실행해요. 원본은 바뀌지 않아요.

   ```sh
   pnpm --filter @mamma-koja/mamma-koja import:local-records
   ```

## 새 버전 배포하기

`main` 에 병합하면 Vercel 이 배포해요. 빌드가 끝나면 사진 저장 공간을 확인하고, 아직 실행하지 않은 데이터베이스 변경을 자동으로 실행해요. 둘 중 하나라도 실패하면 배포도 실패하고, 쓰던 버전이 그대로 돌아가요. PR 미리보기 배포는 둘 다 건너뛰어요.

데이터베이스를 바꾸려면 `apps/mamma-koja/migrations/` 에 다음 번호의 SQL 파일을 추가해요.

- 이미 병합한 파일은 고치지 말고 새 파일을 추가해요. 한 번 실행한 파일은 다시 실행하지 않아요.
- 쓰던 버전도 동작하는 변경만 넣어요. 새 버전이 열리기 전에 실행돼요. 칸이나 테이블을 지울 때는 그것을 쓰지 않는 버전을 먼저 배포해요.
- 새 테이블에는 `ENABLE ROW LEVEL SECURITY` 를 켜요. 켜지 않으면 Supabase 의 공개 API 로 열려요.

## 가족 초대하기

- **우리 가족**: 가족 관리자가 "설정"에서 "가족 초대 링크 만들기"를 눌러 보내요. 7일 동안 여러 명이 쓸 수 있어요. 누군가를 내보내면 그 전에 만든 링크는 쓸 수 없으니 새로 만들어 보내요.
- **다른 가족**: 앱 관리자가 "설정"에서 "새 가족 링크 만들기"를 눌러 보내요. 받은 사람은 자기 가족을 따로 만들고, 서로의 기록은 볼 수 없어요.
- "설정"의 구성원 목록에서 "외할머니"처럼 누구인지 설명을 써요. 자기 설명은 직접 쓰고, 가족 관리자는 모두의 설명을 고칠 수 있어요.
- 가족 관리자는 구성원을 관리자로 바꾸거나 내보내고, 아기를 지울 수 있어요. 기록은 모두 남기고 고칠 수 있어요.

휴대폰에서 "홈 화면에 추가"를 누르면 앱처럼 쓸 수 있어요.

## 기록 보관

- 기록과 사진은 Supabase 에만 있고 백업은 없어요. 앱에서 지운 아기, 기록, 사진은 되돌릴 수 없어요.
- 앨범에는 긴 쪽을 1600px 로 줄인 사진만 있어요. 원본은 휴대폰이나 다른 곳에 남겨 둬요.
- [무료 한도](https://supabase.com/pricing)는 데이터베이스 500MB, 앨범 사진 1GB 예요. 사진 용량은 Supabase 화면의 Storage 에서 확인해요.
- 무료 프로젝트는 일주일 동안 거의 쓰지 않으면 멈춰요. 기록과 사진은 남아 있으니 Supabase 화면에서 다시 켜면 돼요.
