# Инструкция для агента: форк Hermes Desktop

Ты — агент (Claude, ChatGPT/Codex или другой), который ставит или переносит форк Hermes Desktop на машине пользователя. Отвечай пользователю по-русски, коротко.

Корень форка — `fork/`.

## 1. Нумерация

Форки нумеруются сквозь все официальные версии: последний — **22** (`1.08.22`, база 1.0.8). Следующий форк всегда 23, 24 … независимо от того, на чём он сделан (1.0.8, 1.0.9, 1.0.10). Папка и ветка: `fork-<номер>`, в приложении displayVersion `1.<ММ>.<номер>` (база 1.0.8 → `1.08.22`, база 1.0.9 → `1.09.23`).

## 2. Жёсткие правила

1. **Доступы пользователя не трогать.** В домашней папке Hermes (`~/.hermes` на macOS, `HERMES_HOME`) не изменять и не копировать в репозиторий: `auth.json`, `.env`, `config.yaml`, `state.db`, `sessions/`, `profiles/`, `plugin-data/`, ключи SSH. Форк их не требует — после запуска все входы в нейросети прежние.
2. Перед первым запуском форка — копия домашней папки рядом: `ditto ~/.hermes ~/Hermes-backup/hermes-home-$(date +%Y%m%d-%H%M)`.
3. Официальное приложение не изменять. Работать с копией (`~/Applications/Hermes-1.08.22.app`). Не соглашаться в форке на автообновление: оно перезапишет правки.
4. Репозиторий публичный. **Перед каждым `git push`** — проверка из § 7. Ни одного пароля, токена, ключа, почты, IP, имени учётки.
5. Если скрипт пишет `STOP` — ничего не «доправлять» руками в установленном приложении. Перейти к пути из исходников (§ 5).
6. Не засчитывать проверку функцией вместо кнопки: приёмка — в настоящем окне (§ 6).

## 3. Что входит в форк

| Где | Что | Кому |
|---|---|---|
| приложение (`fork/source`, `fork/fork21`, `fork/fork22`) | всё из `1.08.20` (TeamPulse, колонки, предпросмотр, пикер, Ponytail-переключатель — см. `fork/HANDOFF-1.08.20.md`), плюс `.21`: пикер — одна группа на провайдера без строк «Аккаунтов: N» / «Лимит у x/N»; удаление активного профиля возвращает окно на `default`; TeamPulse-опрос канбана в `worker_threads`; свой userData `Hermes-1.08.22`; плюс `.22`: левая панель с автовысотой, лимиты Codex и Claude, рамки групп и учёток, исправления колонок и переключения чатов — `fork/HANDOFF-1.08.20.md`, § 11 | все |
| `fork/home/plugins` + `fork/home/desktop-plugins` | `account-switch` (рейл учёток, серые учётки с датой сброса, ручная проверка лимита), `cloud-quota` (лимиты ChatGPT/Grok), `ponytail` | все |
| только Windows | `patch-acl-fastboot.py` (долгая загрузка из‑за обхода прав каталога cache) | Windows |
| не в репозитории | плагин Claude через частный VPS и его сервер | только владелец |

Зачем каждая правка `.21` и как её проверить — `fork/HANDOFF-1.08.20.md`, § 10, каждая правка `.22` — § 11 и `fork/fork22/src/PLAN.md`. Правки `.20` — там же, §§ 4–5.

## 4. macOS (Apple Silicon), база 1.0.8 — быстрый путь

Нужно: git, python3 ≥ 3.11, gh (или браузер для скачивания). Node берётся из самого Hermes.

```sh
git clone https://github.com/yuriystankevich9-dot/hermes-desktop-fork.git ~/hermes-fork && cd ~/hermes-fork/fork
gh release download fork-22 -p overlay.zip -D windows   # или скачать вручную со страницы Releases в fork/windows/
shasum -a 256 windows/overlay.zip   # должно быть 30123553c6bdf236f3b1737514401bfd48a798af63f645f20cf0ff65f387c667
ditto ~/.hermes ~/Hermes-backup/hermes-home-$(date +%Y%m%d-%H%M)
mkdir -p ~/Applications && ditto /Applications/Hermes.app ~/Applications/Hermes-1.08.22.app
python3 -IB mac/apply-mac.py ~/Applications/Hermes-1.08.22.app windows/overlay.zip
xattr -cr ~/Applications/Hermes-1.08.22.app
codesign --force --deep --sign - ~/Applications/Hermes-1.08.22.app
```

Ожидаемо: `PASS 1.08.20 overlay …`, `PASS 1.08.21 …` и `PASS 1.08.22 …`. Скрипт безопасно запускать повторно. `STOP: … differ from Windows 1.0.8` — мак-сборка 1.0.8 отличается от Windows → § 5.

Плагины (сначала сохранить существующие одноимённые каталоги, если есть):

```sh
for d in plugins/account-switch plugins/cloud-quota plugins/ponytail desktop-plugins/account-switch desktop-plugins/cloud-quota; do
  [ -e ~/.hermes/$d ] && mv ~/.hermes/$d ~/Hermes-backup/$(echo $d | tr / -)-$(date +%s)
  mkdir -p ~/.hermes/$(dirname $d) && cp -R home/$d ~/.hermes/$d
done
```

Включить плагины в окне форка: Настройки → Плагины (`account-switch`, `cloud-quota`, `ponytail`).

Пробный запуск — отдельно от рабочего, с изолированным бэкендом (имя бинарника посмотреть в `Contents/MacOS`):

```sh
HERMES_DESKTOP_USER_DATA_DIR="$HOME/Library/Application Support/Hermes-1.08.22-test" HERMES_DESKTOP_ISOLATED_BACKEND=1 \
  ~/Applications/Hermes-1.08.22.app/Contents/MacOS/<бинарник>
```

После приёмки (§ 6) — обычный запуск двойным кликом по `Hermes-1.08.22.app`.

## 5. Путь из исходников и новые официальные версии

Новая база (1.0.9 и т.д.) или STOP на быстром пути:

1. `git clone --depth 1 --branch <тег> https://github.com/NousResearch/hermes-agent.git src`.
2. Для 1.0.8: `python3 -IB fork/apply_source.py src --portable` (точный коммит). Для другой версии скрипт остановится — переносить правки: `git -C src apply -3 ../fork/changes/tracked.patch`, новые файлы из `fork/source/` (список `fork/inventory/source.json`), конфликты решать по смыслу из `HANDOFF-1.08.20.md` §§ 4–5.
3. Правки `.21` в исходниках: пикер — `apps/desktop/src/app/shell/model-catalog-menu.tsx` (не дробить провайдера по `usage.accounts`) и `components/provider-status-chip.tsx` (без пул-чипа); возврат на `default` — обработчики удаления профиля в `apps/desktop/src/store/profile.ts` / `app/profiles/delete-profile-dialog.tsx` (при ошибке удаления активного профиля всё равно переключить на `default`); TeamPulse — снимок канбана в `apps/desktop/electron` вынести в `worker_threads`, один снимок за раз; userData — `Hermes-1.<ММ>.<номер>`. Готовые минифицированные варианты для сверки смысла — `fork/fork21/*.mjs`. Правок `.22` в `fork/source` тоже нет: список с причинами — `FIXES` в `fork/fork22/src/patch22.py`, модули — `rail22.*` и `limits22.*` рядом.
4. Сборка — `HANDOFF-1.08.20.md` § 7 (pnpm, `bundle-electron-main.mjs`, vite, `build/pack20.mjs`). Штамп платформы брать из официального пакета той же платформы.
5. Тесты: `python3 -IB fork/verify.py` + приёмка § 6.
6. Результат — новый номер форка (§ 1), ветка `fork-<номер>`, обновить `fork/` и этот файл. Если место правки в новой версии изменилось — описать в `HANDOFF` (§ 10 или новый §), что и почему переделано.

## 6. Приёмка в окне

- Рейл учёток внизу колонки чатов; радужная рамка только у активных учёток.
- ПКМ по учётке → «Проверить лимит»: при 0 % учётка серая, подпись «Имя · до <дата, время>», кликом не выбирается, Hermes её пропускает; после сброса или проверки с ненулевым остатком — снова обычная.
- Пикер: одна группа на провайдера; короткие имена моделей.
- TeamPulse — на месте, ввод в чат не подвисает при запущенных задачах канбана.
- Удаление не-default профиля, который активен, → окно на `default`.
- Перезапуск окна: все входы в нейросети на месте, ничего не просит заново.

## 7. Перед `git push`

```sh
git diff --cached --name-only | grep -Ei '(auth\.json|\.env|config\.yaml|state\.db|names\.json|id_rsa|id_ed25519|\.pem|known_hosts)$' && echo STOP
git diff --cached | grep -nEi '(sk-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9]|gh[pousr]_[A-Za-z0-9]{20,}|xai-[A-Za-z0-9]{20,}|eyJ[A-Za-z0-9_-]{30,}\.|BEGIN [A-Z ]*PRIVATE KEY|refresh_token"?\s*[:=]\s*"[^"]|access_token"?\s*[:=]\s*"[^"]|[A-Za-z0-9._%+-]+@(gmail|yandex|mail|icloud|outlook)\.)'
```

Любое совпадение — убрать до пуша. Также глазами: IP-адреса, имена учёток, пути с именем пользователя.

Права: на машине владельца агент пушит в ветку `fork-<номер>`. На чужой машине (друг) — не пушить; изменения отдать владельцу файлом `git format-patch` или PR из своего форка GitHub.
