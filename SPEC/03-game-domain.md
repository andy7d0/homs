# 03 — Игровая модель

Игры — детективные расследования. Источник истины для контента — `*.php` файлы в `src/app/ext/user/games-defaults/`. Стейт сессии — JSON на сервере.

## Дефолт игры

Файл: `src/app/ext/user/games-defaults/<game_type>.php`. Возвращает объект со следующими полями:

| Поле | Тип | Смысл |
|---|---|---|
| `title` | string | Название (показывается в карточке/на экране) |
| `info` | string | Краткое описание (одна строка) |
| `difficulty` | int (1–5) | Сложность (звёзды) |
| `description` | markdown string | Описание дела (показывается в фазе `description`) |
| `revelation` | markdown string | Раскрытие правды (фаза `done`, модалка «А на самом деле…») |
| `extra` | int[] | Номера карт (по позиции в `cards`), которые лишние |
| `cards` | array | Колода (минимум 25). Каждая карта — `{ value, text?, color? }` |
| `questions` | array | Вопросы: `{ text, options: string[], correct: int[] }` |

`correct` очищается на стороне клиента/при старте (см. ниже). См. пример в `games-defaults/ubiystvo-v-osobyake.php`.

## Идентификатор игры

`game_id = "<game_type>_" + bin2hex(random_bytes(16))` (32 hex). Извлечение `game_type` из id — `substr(0, strrpos($id, '_'))`.

## Состояние сессии

`state` (JSON):

```jsonc
{
  "state": "waiting" | "description" | "investigation" | "answering" | "done",
  "master": "<peerCode>",            // создатель игры
  "players": [{ "id": "<peerCode>", "hand": [] }, ...],
  "game_type": "<game_type>",
  "version": "<serverTimeMs>.<inc>.<windowId>.<peerCode>",  // для CAS
  "title": "...",
  "info": "...",
  "description": "...",
  "difficulty": 4,
  "questions": [ { "text": "...", "options": ["..."] } ],   // без correct

  // появляются по фазам:
  "deck":  [...],   // оставшаяся колода (после раздачи на линию)
  "line":  [...],   // ровно 5 карт в фазе investigation
  "table": [...],   // ушедшие с линии «нужные» карты
  "trash": [...],   // сброшенные «extra» карты

  "currentQuestion": 0,
  "answers":         [null, null, ...],   // индексы выбранных опций по Q

  "checkResults":    [ { "question_index", "correct", "correct_options" }, ... ],
  "correctCount":    4,
  "totalScore":      13,                  // = questionScore + trashScore
  "trashScore":      3,
  "revelation":      "..."                // копия из defaults для клиента
}
```

## Фазы (state machine)

```
            ┌──────────┐
   start →  │ waiting  │  ← мастер жмёт «Все в сборе»
            └────┬─────┘
                 ▼
            ┌──────────┐
            │description│  ← «Взять дело» (мастер)
            └────┬─────┘
                 ▼
       ┌────────────────┐
       │ investigation  │  ← 5 карт на линии, остаток в deck
       │  ↺  trash → table+deck[0:5] → line, deck=deck[5:]
       │  ↺  мастер жмёт «К вопросам»
       └────────┬───────┘
                ▼
          ┌──────────┐
          │answering │  ← 10 вопросов
          │  ↺  answers[i] = optionIndex
          │  ↺  currentQuestion = i
          │  ↺  мастер жмёт «Завершить»
          └────┬─────┘
               ▼
          ┌──────────┐
          │   done   │  ← результаты + рейтинг
          └──────────┘
```

## Конкурентность (CAS)

Стейт хранится как один JSON-файл. Параллельных мастеров быть не может (только создатель может менять стейт), но `game-op~save` и `game-op~join` работают через CAS:

- Клиент отправляет `old_version` (то, что видел в прошлом запросе).
- Сервер: если `old_version === current.version` — пишет новый state, возвращает его.
- Иначе — **возвращает текущее состояние без записи**. Клиент обязан перебазироваться (`mutateWithCAS` в `game.jsx` повторяет попытку).

Алгоритм клиента (`mutateWithCAS`):

```
loop {
  oldVersion = current?.version ?? "";
  newVersion = getGlobalUniqueCode();
  newState = buildNewState(current);
  newState.version = newVersion;
  result = api_post(route, { game_id, new_state, old_version: oldVersion });
  if (result.version === newVersion) {
    history.push(current);
    return result;
  }
  current = result;  // перебазирование
}
```

`getGlobalUniqueCode()` = `${serverTimeMs}.${inc}.${windowId}.${peerCode}` — монотонная глобальная метка.

## Переходы состояний (реализация)

В `src/web/gamer/game.jsx`:

| Действие | Маршрут | buildNewState | Кто |
|---|---|---|---|
| Присоединиться | `game-op~join` | `players = [...s.players, { id: myId }]` | любой |
| Открыть дело | `game-op~save` | `state: 'description'` | мастер |
| Взять дело | `game-op~save` | `state: 'investigation'`, `line = deck[0:5]`, `deck = deck[5:]` | мастер |
| Сбросить карту | `game-op~save` | удалить из `line[index]`, остальные в `table`, новые 5 из `deck` в `line`, остаток в `deck`, удалённая в `trash` | мастер |
| К вопросам | `game-op~save` | `state: 'answering'`, `currentQuestion: 0`, `answers: []` | мастер |
| Ответ | `game-op~save` | `answers[i] = optionIndex` | мастер |
| Перейти к Q | `game-op~save` | `currentQuestion = i` | мастер |
| Завершить | `game-check~check` → `game-op~save` | `state: 'done'` + результаты | мастер |

Все мутации стейта — только мастером. Серверная проверка в `save_game_state_with_cas(..., $master_check=true)`: `x-peer` должен совпасть с `state.master`. Иначе — 403.

`join` — единственный мутатор, не требующий мастерства: добавляет `{id: x-peer}` в `players`, если игры ещё `waiting`. Если игрок уже в `players` — возвращает текущее состояние как успех (no-op).

## Периодический опрос

`game.jsx`: после монтирования, если `!loading && !late`, `setInterval(2000)` → `game-op~read`. При изменении `version` — обновление `gameData`. Если за это время состояние ушло из `waiting` и нас нет в `players` — `setLate(true)`.

## Проверка и подсчёт очков

`POST /app/ext/gamer/game-check~check` (`game_id`, `answers`):

1. Прочитать `state` игры.
2. Найти дефолты `<game_type>.php` (по `$state->game_type`, fallback — по `game_id`).
3. По `defaults->questions` + `defaults->extra`:
   - **Вопросы**: `+2` за каждый правильный ответ (`user_answer ∈ q.correct`). `correct_count` = кол-во верных.
   - **Trash**: `+1` за каждую верно сброшенную `extra` (card.value ∈ extra), `-1` за каждую ошибочно сброшенную (card.value ∉ extra).
4. Вернуть:
   ```jsonc
   {
     "results": [{ "question_index", "correct", "correct_options" }, ...],
     "total": 10,
     "correct_count": 4,
     "trash_score": 3,
     "trash_details": [{ "card_value", "is_extra" }, ...],
     "total_score": 11,           // = 2*correct_count + trash_score
     "revelation": "..."          // текст из defaults
   }
   ```

После — `game-op~save` со `state: 'done'`, `checkResults`, `correctCount`, `totalScore`, `trashScore`, `revelation`.

## Рейтинг (клиент)

`getRating(score)` в `GamePlay.jsx`:

| Очки | Звание |
|---|---|
| 23+ | Великий Хомс |
| 19–22 | Смышленый Хомс |
| 15–18 | Проницательный Хомс |
| 10–14 | Старательный Хомс |
| 5–9 | Рассеянный Хомс |
| ≤4 | Хомс Тугодум |

## Опоздавший игрок

Если зашёл `game-op~read` и:
- `state !== 'waiting'` и его `peerCode` нет в `players` — `setLate(true)` → `<LateScreen />`.

## `step_back` (откат)

Глобальная функция `window.step_back()` в `GamePage`. Берёт верхушку `historyRef` (локальный стек до 50 CAS-операций) и отправляет обратно через `game-op~save` с `newVersion = getGlobalUniqueCode()`. При конфликте вернёт ошибку и вернёт состояние в стек.
