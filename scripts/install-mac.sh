#!/bin/sh
# Mac 에 로그인하면 앱이 저절로 켜지고 매일 새벽 4시에 백업하도록 등록한다.
# 코드를 새로 받은 뒤 다시 실행하면 새 버전으로 바뀐다.
set -eu

cd "$(dirname "$0")/.."
REPO_DIR=$(pwd -P)
APP_DIR="$REPO_DIR/apps/mamma-koja"
DATA_DIR="$REPO_DIR/data"
NODE=$(command -v node)
AGENTS_DIR="$HOME/Library/LaunchAgents"
DOMAIN="gui/$(id -u)"

# npm 으로 설치했던 이전 버전의 패키지가 남아 있으면 새 설치와 섞인다.
if [ -f node_modules/.package-lock.json ]; then rm -rf node_modules; fi

# pnpm 을 따로 설치하지 않아도 저장소가 정한 버전으로 실행한다.
PNPM=$("$NODE" -p 'require("./package.json").packageManager')
npx --yes "$PNPM" install --frozen-lockfile
npx --yes "$PNPM" run build
mkdir -p "$AGENTS_DIR" "$DATA_DIR"

# write_agent <이름> <실행 조건 plist 조각> <node 인자...>
write_agent() {
  label=$1
  schedule=$2
  shift 2
  arguments=""
  for argument in "$NODE" "$@"; do
    arguments="$arguments<string>$argument</string>"
  done
  cat > "$AGENTS_DIR/$label.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$label</string>
  <key>WorkingDirectory</key><string>$APP_DIR</string>
  <key>EnvironmentVariables</key>
  <dict><key>MAMMA_KOJA_DATA_DIR</key><string>$DATA_DIR</string></dict>
  <key>ProgramArguments</key><array>$arguments</array>
  $schedule
  <key>StandardOutPath</key><string>$DATA_DIR/$label.log</string>
  <key>StandardErrorPath</key><string>$DATA_DIR/$label.log</string>
</dict>
</plist>
PLIST
  plutil -lint -s "$AGENTS_DIR/$label.plist"
  # 등록된 적이 없으면 해제할 것이 없어 실패하는 것이 정상이다.
  launchctl bootout "$DOMAIN/$label" 2>/dev/null || true
  # 해제는 뒤늦게 끝나므로 곧바로 등록하면 실패할 수 있다.
  attempts=0
  until launchctl bootstrap "$DOMAIN" "$AGENTS_DIR/$label.plist"; do
    attempts=$((attempts + 1))
    [ "$attempts" -lt 5 ] || exit 1
    sleep 1
  done
}

write_agent com.mamma-koja.server \
  "<key>RunAtLoad</key><true/><key>KeepAlive</key><true/>" \
  node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3210
write_agent com.mamma-koja.backup \
  "<key>StartCalendarInterval</key><dict><key>Hour</key><integer>4</integer><key>Minute</key><integer>0</integer></dict>" \
  scripts/backup.mjs

echo "설치했어요. 이 Mac 에서 http://127.0.0.1:3210 을 열어 확인하세요."
