# Obsicraft

Локальное веб-пространство второго мозга: заметки в Markdown, живая карта знаний, задачи, календарь и быстрый захват мыслей.

## Установка в Windows (без WSL)

Нативный PowerShell-установщик: [`install.ps1`](./install.ps1). Поддерживается Windows 10/11 с Windows PowerShell 5.1 или PowerShell 7. Права администратора для установки Obsicraft не требуются.

**Сначала установите Node.js LTS (с npm) и Git**, если их ещё нет:

```powershell
winget install --id OpenJS.NodeJS.LTS -e
winget install --id Git.Git -e
```

Эти команды установки системных зависимостей могут отдельно запросить подтверждение Windows. После этого откройте **новое окно PowerShell**. Поддерживаемые версии Node.js: 20.19+ или 22.12+.

### Установка из основной ветки main

```powershell
$installer = Join-Path $env:TEMP ('obsicraft-install-' + [guid]::NewGuid().ToString('N') + '.ps1')
Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/sanamax/obsicraft/main/install.ps1' -OutFile $installer -ErrorAction Stop
powershell.exe -NoProfile -ExecutionPolicy Bypass -File $installer
```

Если открыта **командная строка CMD** (`C:\Users\имя>`), используйте команды для CMD:

```cmd
curl.exe -fL "https://raw.githubusercontent.com/sanamax/obsicraft/main/install.ps1" -o "%TEMP%\obsicraft-install.ps1" && powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%TEMP%\obsicraft-install.ps1"
```

Не передавайте содержимое `.ps1` напрямую в `ScriptBlock.Create` или `Invoke-Expression`: Windows PowerShell 5.1 может сохранить BOM из HTTP-ответа как символ строки и сообщить об ошибках `CmdletBinding` / `param`. При запуске файла через `-File` кодировка определяется корректно.

Команда исполняет код из репозитория. Безопаснее сначала скачать скрипт, прочитать и затем запустить:

```powershell
Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/sanamax/obsicraft/main/install.ps1' -OutFile "$env:TEMP\obsicraft-install.ps1"
notepad "$env:TEMP\obsicraft-install.ps1"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$env:TEMP\obsicraft-install.ps1"
```

`ExecutionPolicy Bypass` применяется только к этому процессу; системная политика не меняется. Корпоративная политика может запретить запуск — в этом случае обратитесь к администратору. Скрипт не подписан Authenticode.

### Что делает Windows-установщик

- Клонирует выбранную ветку и выполняет `npm ci` / `npm run build`.
- Устанавливает production-файлы в `%LOCALAPPDATA%\Programs\Obsicraft`; `node_modules` не копируются.
- Создаёт ярлыки **Obsicraft** на рабочем столе и в меню «Пуск», запускающие `%LOCALAPPDATA%\Programs\Obsicraft\Obsicraft.cmd`, а также ярлык удаления в меню «Пуск».
- Не устанавливает службу, не меняет PATH, не запускает сервер в фоне и не запрашивает секреты.
- При ошибке удаляет созданные этой попыткой файлы; существующую установку и ярлыки не перезаписывает.

Запустите ярлык **Obsicraft**, оставьте окно сервера открытым и перейдите на **http://localhost:4173**. Остановить сервер можно через `Ctrl+C`. Либо запускайте из PowerShell:

```powershell
& "$env:LOCALAPPDATA\Programs\Obsicraft\Obsicraft.cmd"
& "$env:LOCALAPPDATA\Programs\Obsicraft\Obsicraft.cmd" --port 4180
```

Сервер доступен только на этом компьютере. Он не является облачной версией приложения. Смена порта означает отдельное хранилище браузера — заранее экспортируйте важные заметки.

### Восстановление ярлыка без переустановки

Если приложение уже установлено, выполните следующую команду **в CMD**. Она создаст (или обновит) ярлык `Obsicraft.lnk` на фактическом рабочем столе текущего пользователя, включая перенаправленный в OneDrive. Ярлык запускает `Obsicraft.cmd` из стандартной папки установки:

```cmd
powershell.exe -NoProfile -Command "$app = Join-Path $env:LOCALAPPDATA 'Programs\Obsicraft'; $cmd = Join-Path $app 'Obsicraft.cmd'; if (-not (Test-Path -LiteralPath $cmd)) { throw 'Obsicraft.cmd not found. Install Obsicraft first.' }; $s = New-Object -ComObject WScript.Shell; $l = $s.CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'), 'Obsicraft.lnk')); $l.TargetPath = $cmd; $l.WorkingDirectory = $app; $l.Description = 'Start Obsicraft - http://localhost:4173'; $l.Save()"
```

Например, для пользователя `adm` цель ярлыка — `C:\Users\adm\AppData\Local\Programs\Obsicraft\Obsicraft.cmd`. При нестандартной установке укажите свою папку вместо `Join-Path $env:LOCALAPPDATA 'Programs\Obsicraft'`. Восстановление ярлыка не переустанавливает и не обновляет приложение.

### Своя папка и удаление

Своя папка / без ярлыков (после скачивания скрипта):

```powershell
.\install.ps1 -InstallDir "$env:USERPROFILE\Apps\Obsicraft" -NoShortcuts
```

Для удаления **сначала закройте сервер**, затем запустите **Uninstall Obsicraft** в меню «Пуск» или `%LOCALAPPDATA%\Programs\Obsicraft\Uninstall.cmd` и подтвердите `YES`. Удаление не затрагивает Obsidian vault и данные браузера. Повторная установка не является автообновлением: сначала сделайте резервную копию, удалите приложение и установите заново.

### Если Uninstall.cmd не удаляет приложение или нет ярлыка удаления

Закройте сервер Obsicraft. Для старой установки выполните **в CMD** восстановление деинсталлятора и ярлыка меню «Пуск» (заметки и vault не меняются):

```cmd
curl.exe -fL "https://raw.githubusercontent.com/sanamax/obsicraft/arena/b5c44da3-obsicraft/scripts/repair-windows.ps1" -o "%TEMP%\obsicraft-repair.ps1" && powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%TEMP%\obsicraft-repair.ps1"
```

После восстановления запустите **Uninstall Obsicraft** в меню «Пуск» или `%LOCALAPPDATA%\Programs\Obsicraft\Uninstall.cmd`. Подтвердите удаление, введя `YES` латинскими буквами. Если файлы заняты, закройте сервер, терминалы и окна Проводника в папке приложения. При ошибке окно CMD теперь остаётся открытым с сообщением, а не исчезает сразу.

Обновлённый CMD-деинсталлятор перед удалением переходит во временную папку. Ярлык удаления также запускается вне каталога приложения, чтобы рабочая папка не мешала удалению. Восстановление предназначено для установки с `installation.json`; при отсутствии этого файла скрипт останавливается, не удаляя данные.

Тест установки под Windows PowerShell 5.1, запуска `.cmd`, production-сервера, создания ярлыков, защиты от перезаписи и удаления запускается в GitHub Actions: [Windows installer](https://github.com/sanamax/obsicraft/actions/workflows/windows-installer.yml).

## Установка одной командой

Для Linux, macOS и WSL:

```bash
curl -fsSL https://raw.githubusercontent.com/sanamax/obsicraft/main/install.sh | bash
```

**Linux, macOS, Windows через WSL.** Предварительно нужны `curl`, Git и Node.js **20.19+ или 22.12+** с npm. Установщик не устанавливает системные пакеты, не использует `sudo`, не меняет shell-профиль и не запускает фоновые службы.

Он скачивает исходники, выполняет `npm ci` и `npm run build`, затем сохраняет только production-сборку и сервер без runtime-зависимостей:

- приложение: `~/.local/share/obsicraft`;
- команда запуска: `~/.local/bin/obsicraft`.

Запустите:

```bash
~/.local/bin/obsicraft
```

Откройте **http://localhost:4173**. Остановка — `Ctrl+C`. Если `~/.local/bin` есть в `PATH`, достаточно команды `obsicraft`. В противном случае установщик выведет строку добавления в `PATH`.

```bash
obsicraft --port 4180        # другой порт
obsicraft --help             # справка
```

Сервер по умолчанию слушает только `127.0.0.1`, не имеет авторизации и не публикуется в интернет. Для осознанного сетевого доступа используйте `--host 0.0.0.0`; для микрофона и доступа к папке вне localhost нужен HTTPS. Смена порта/домена создаёт другой origin и отдельное хранилище браузера: сначала экспортируйте заметки и резервную копию.

### Проверка скрипта перед установкой

Запуск `curl | bash` исполняет код из репозитория, включая сборочные скрипты npm-зависимостей. Можно сначала скачать и прочитать установщик:

```bash
curl -fsSL https://raw.githubusercontent.com/sanamax/obsicraft/main/install.sh -o install.sh
less install.sh
bash install.sh
```

При ошибке загрузки/сборки временные файлы удаляются. Существующие приложение и команда **никогда не перезаписываются**. Повторный запуск установщика не является обновлением.

### Своя папка или ветка

```bash
curl -fsSL https://raw.githubusercontent.com/sanamax/obsicraft/main/install.sh | \
  OBSICRAFT_INSTALL_DIR="$HOME/Applications/Obsicraft" \
  OBSICRAFT_BIN_DIR="$HOME/.local/bin" \
  OBSICRAFT_REF=main bash
```

`OBSICRAFT_REF` — ветка или тег с поддержкой установщика. По умолчанию используется репозиторий `sanamax/obsicraft`; для доверенного форка можно явно указать `OBSICRAFT_REPOSITORY`.

**До слияния этой ветки в `main`** установщик можно проверить из исходников командой `OBSICRAFT_REF=arena/b5c44da3-obsicraft bash install.sh` после публикации ветки. Неопубликованные локальные изменения по URL GitHub недоступны.

### Удаление и повторная установка

Остановите сервер. Для стандартных путей:

```bash
rm -f "$HOME/.local/bin/obsicraft"
rm -rf "$HOME/.local/share/obsicraft"
```

Для нестандартной установки удаляйте только каталоги, выбранные при установке. Vault Obsidian и данные браузера установщик не удаляет. Перед переустановкой сделайте резервную копию. Затем повторите команду установки. Автообновления и системная служба пока не предусмотрены.

## Запуск

```bash
npm install
npm run dev
```

Для запуска собранного приложения без Vite: `npm run build && npm start` (localhost:4173).

Vite запускается на `0.0.0.0:5173`. Для production: `npm run build`, затем разместить `dist/` на статическом HTTPS-хостинге. `npm run preview` — локальная проверка production-сборки.

## Что работает

- Русскоязычный адаптивный интерфейс, тёмная тема, локально поставляемый шрифт Manrope.
- Анимированный SVG-граф со светящимися узлами, движением частиц, масштабированием, фильтрами коллекций, паузой и открытием заметок.
- Граф содержит декоративную фоновую сеть и подписанные узлы реальных заметок. Заметки и связи `[[Название заметки]]` дополняют граф. Фоновая сеть не является семантическим AI-анализом.
- Вращение графа по двум осям перетаскиванием мыши или пальцем; стрелки клавиатуры при фокусе на графе. Колёсико мыши приближает и отдаляет граф (60–170%) без прокрутки страницы под курсором. Кнопка центрирования сбрасывает вращение и масштаб.
- Markdown-редактор: создание, редактирование, удаление, коллекции, импорт нескольких `.md`, скачивание `.md`.
- Блок «Связи с заметками» в редакторе: выбор нескольких существующих заметок, удаление связей и синхронизация с `[[wiki-ссылками]]` в тексте. Реальные связи выделяются на графе более яркими линиями.
- Полнотекстовый поиск и `Ctrl/Cmd + K`; новая заметка — `Ctrl/Cmd + N`.
- Задачи: создание, выполнение, удаление и прогресс.
- Календарь: переключение месяцев, создание и удаление событий, импорт и экспорт `.ics`.
- Локальный помощник: поиск по словам в заметках, `Запомни: …` для сохранения мысли, `Задача: …` для создания задачи. Генеративная модель не подключена.
- Голосовая диктовка через Web Speech API в поддерживаемых браузерах. Для работы требуется разрешение на микрофон и HTTPS либо localhost. Сервис распознавания зависит от браузера и может передавать аудио его провайдеру.
- Автосохранение заметок, задач и событий в `localStorage`; экспорт резервной копии JSON.

## Obsidian

Кнопка **Подключить Obsidian** открывает выбор папки через File System Access API (Chrome/Edge). Выберите существующий vault. Приложение импортирует `.md` из корня папки и при сохранении заметок в редакторе записывает Markdown в выбранную папку.

Это прямой доступ к локальным файлам, не подключение к облаку Obsidian Sync. После перезагрузки страницы доступ к папке нужно выдать повторно. Запись может перезаписать существующий файл с тем же названием — используйте отдельную папку или резервную копию. Вложенные папки, отслеживание внешних изменений, переименование и удаление файлов vault пока не реализованы. Изменение названия создаёт новый файл; удаление заметки в интерфейсе не удаляет файл с диска. Быстрые команды помощника сохраняют заметки локально; для записи в vault откройте заметку в редакторе и сохраните её.

Если API папок недоступен или заблокирован браузером внутри iframe, откройте приложение отдельно либо используйте импорт/экспорт `.md`.

## Google Calendar и AI

В настройках доступен ручной обмен событиями `.ics` с Google Calendar. Это не автоматическая синхронизация; OAuth, серверное хранение токенов и фоновые задачи не реализованы. Пароли и ключи не запрашиваются. Импортёр поддерживает обычные события с `SUMMARY` и `DTSTART`; повторения и сложные часовые пояса не разворачиваются.

Для развития сервиса понадобятся:

1. Backend с Google OAuth, защищённым хранением refresh-токенов и синхронизацией событий.
2. Серверный адаптер AI-провайдера с поиском контекста по Markdown и потоковыми ответами. Секретные ключи нельзя помещать в frontend.
3. Полноценный индекс vault, обработка файловых конфликтов и семантический граф.

Демонстрационные заметки и задачи создаются при первом запуске. Все изменения сохраняются только на текущем устройстве. Очистка данных браузера удаляет локальную базу; используйте Markdown-экспорт, резервную копию или папку vault.

## Проверка

```bash
npm run build
npx playwright install --with-deps chromium
# В другом терминале должен работать npm run dev
npm run test:smoke
npm run test:graph
npm run test:install
```

Smoke-тест проверяет создание и сохранность заметок после перезагрузки, задачи, события календаря, локальный помощник, мобильное меню, отсутствие горизонтального переполнения и ошибок JavaScript. Тест `test:graph` отдельно проверяет вращение мышью, различение клика и перетаскивания узлов, сброс вида, клавиатуру, выбор и удаление нескольких связей, линии графа и сохранение после перезагрузки. При необходимости задайте `CHROMIUM_EXECUTABLE_PATH` для системного Chromium. Скриншоты теста сохраняются в `/tmp`, вне репозитория.

## Технологии

React 19 · Vite 6 · Lucide · SVG/SMIL · CSS · Web Speech API · File System Access API.

## Деплой на GitHub Pages

Workflow `.github/workflows/deploy-pages.yml` собирает и публикует приложение при push в `main`.
Владелец репозитория должен один раз включить **Settings → Pages → Build and deployment → Source: GitHub Actions**.
После успешного workflow адрес сайта: `https://sanamax.github.io/obsicraft/`.
Пока Pages не включён и workflow не завершился успешно, этот адрес не является подтверждением работающего деплоя.

Для локальной проверки сборки Pages: `GITHUB_PAGES=true npm run build` (Bash).
Обычная установка продолжает собираться с корнем `/`; только Pages использует `/obsicraft/`.
На новом домене будет отдельное хранилище браузера — импортируйте Markdown вручную.
