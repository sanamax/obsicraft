#!/usr/bin/env bash
# Obsicraft user-local installer. Review this file before piping it to bash.
# Requires Bash 3.2+, Git, Node.js 20.19+ and npm. Never invokes sudo.
set -euo pipefail

# Define the complete installer before executing it (safe for curl | bash).
main() {

  fail() { printf '\nОшибка: %s\n' "$*" >&2; exit 1; }
  info() { printf '%s\n' "$*"; }

  case "${1:-}" in
    -h|--help)
      cat <<'HELP'
  Установка Obsicraft (Linux, macOS, WSL)

    bash install.sh

  Требуются Git, Node.js 20.19+ (либо 22.12+) и npm.
  Без sudo. Установщик не запускает сервер автоматически.

  Переменные окружения:
    OBSICRAFT_INSTALL_DIR  Каталог приложения (по умолчанию ~/.local/share/obsicraft)
    OBSICRAFT_BIN_DIR      Каталог команды (по умолчанию ~/.local/bin)
    OBSICRAFT_REF          Ветка или тег Git (по умолчанию main)
    OBSICRAFT_REPOSITORY   Git-репозиторий (по умолчанию https://github.com/sanamax/obsicraft.git)

  Если приложение или команда уже существуют, установщик ничего не перезаписывает.
HELP
      exit 0 ;;
    '') ;;
    *) fail "Неизвестный аргумент: $1. Справка: bash install.sh --help" ;;
  esac

  case "$(uname -s)" in Linux|Darwin) ;; *) fail 'Поддерживаются Linux, macOS и Windows через WSL.' ;; esac
  [ -n "${HOME:-}" ] || fail 'Не задан HOME.'
  for tool in git node npm mktemp; do
    command -v "$tool" >/dev/null 2>&1 || fail "Не найден $tool. Установите Git и Node.js 20.19+ (вместе с npm), затем повторите команду."
  done
  node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit((major === 20 && minor >= 19) || (major === 22 && minor >= 12) || major > 22 ? 0 : 1)' \
    || fail "Неподдерживаемая версия Node.js: $(node --version). Нужна 20.19+ или 22.12+."

  install_dir="${OBSICRAFT_INSTALL_DIR:-$HOME/.local/share/obsicraft}"
  bin_dir="${OBSICRAFT_BIN_DIR:-$HOME/.local/bin}"
  repository="${OBSICRAFT_REPOSITORY:-https://github.com/sanamax/obsicraft.git}"
  ref="${OBSICRAFT_REF:-main}"
  case "$install_dir" in /*) ;; *) fail 'OBSICRAFT_INSTALL_DIR должен быть абсолютным путём.' ;; esac
  case "$bin_dir" in /*) ;; *) fail 'OBSICRAFT_BIN_DIR должен быть абсолютным путём.' ;; esac
  [ "$install_dir" != / ] || fail 'Нельзя устанавливать в корень файловой системы.'
  [ ! -e "$install_dir" ] && [ ! -L "$install_dir" ] || fail "Каталог уже существует: $install_dir. Он оставлен без изменений."
  [ ! -e "$bin_dir/obsicraft" ] && [ ! -L "$bin_dir/obsicraft" ] || fail "Команда уже существует: $bin_dir/obsicraft. Она оставлена без изменений."

  # Work inside a new private directory. Clean only files created by this run.
  work_dir="$(mktemp -d "${TMPDIR:-/tmp}/obsicraft-install.XXXXXXXX")"
  stage_dir=''
  created_install=0
  created_launcher=0
  success=0
  cleanup() {
    code=$?
    trap - EXIT
    if [ "$success" -ne 1 ]; then
      [ "$created_launcher" -eq 0 ] || rm -f -- "$bin_dir/obsicraft"
      [ "$created_install" -eq 0 ] || rm -rf -- "$install_dir"
      printf '\nУстановка не завершена. Предыдущие установки не изменены.\n' >&2
    fi
    [ -z "$stage_dir" ] || rm -rf -- "$stage_dir"
    rm -rf -- "$work_dir"
    exit "$code"
  }
  trap cleanup EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM

  info '✧ Установка Obsicraft'
  info "Получение исходников: $repository ($ref)"
  git -c core.hooksPath=/dev/null clone --depth 1 --branch "$ref" -- "$repository" "$work_dir/source"
  [ -f "$work_dir/source/package-lock.json" ] || fail 'В выбранной версии нет package-lock.json.'
  [ -f "$work_dir/source/scripts/serve.mjs" ] || fail 'В выбранной версии ещё нет установщика сервера. Выберите ветку с поддержкой установки.'
  (
    cd "$work_dir/source"
    info 'Установка зависимостей по lock-файлу…'
    npm ci --no-audit --no-fund
    info 'Сборка приложения…'
    npm run build
  )
  [ -f "$work_dir/source/dist/index.html" ] || fail 'Сборка не создала dist/index.html.'

  # Only copy the production assets and dependency-free server, not node_modules.
  mkdir -p -- "$(dirname "$install_dir")" "$bin_dir"
  stage_dir="$(mktemp -d "$(dirname "$install_dir")/.obsicraft-stage.XXXXXXXX")"
  cp -R -- "$work_dir/source/dist" "$stage_dir/dist"
  cp -- "$work_dir/source/scripts/serve.mjs" "$stage_dir/server.mjs"
  cp -- "$work_dir/source/LICENSE" "$stage_dir/LICENSE"
  git -C "$work_dir/source" rev-parse HEAD > "$stage_dir/REVISION"
  # mkdir is atomic and refuses to overwrite a directory created in the meantime.
  mkdir -- "$install_dir" || fail 'Каталог установки появился во время сборки. Остановка без перезаписи.'
  created_install=1
  cp -R -- "$stage_dir/." "$install_dir/"

  # Bash %q safely escapes spaces, quotes and metacharacters in user paths.
  {
    printf '#!/usr/bin/env bash\nset -euo pipefail\n'
    printf 'command -v node >/dev/null 2>&1 || { echo "Нужен Node.js 20.19+" >&2; exit 1; }\n'
    printf 'exec node %q "$@"\n' "$install_dir/server.mjs"
  } > "$work_dir/obsicraft"
  chmod 755 "$work_dir/obsicraft"
  # noclobber also protects existing and dangling symlinks.
  (set -o noclobber; cat "$work_dir/obsicraft" > "$bin_dir/obsicraft") \
    || fail 'Не удалось создать команду без перезаписи существующего файла.'
  created_launcher=1
  chmod 755 "$bin_dir/obsicraft"
  success=1
  info ''
  info 'Готово! Obsicraft установлен.'
  printf 'Запуск: %q\n' "$bin_dir/obsicraft"
  info 'Затем откройте http://localhost:4173. Остановка: Ctrl+C.'
  case ":$PATH:" in
    *":$bin_dir:"*) info 'Команда obsicraft уже доступна в PATH.' ;;
    *) printf '\nДля короткой команды в текущем терминале выполните:\n  export PATH=%q:"$PATH"\n' "$bin_dir"
       info 'Чтобы сохранить PATH, добавьте эту строку в ~/.bashrc или ~/.zshrc.' ;;
  esac
  info ''
  info 'Заметки хранятся в браузере, а подключённый vault — в выбранной папке.'
  info 'Проверка: obsicraft --help. Сервер доступен только на этом компьютере.'
}

main "$@"
