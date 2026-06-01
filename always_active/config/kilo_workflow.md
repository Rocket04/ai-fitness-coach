# Workflow & Process Guidelines

## Model Selection by Task Type

- **SWE 1.6 Fast/SWE 1.6** — быстрые правки, простой рефакторинг, выполнение рутинных действий. Используется по умолчанию.
- **Kimi K2.6** — написание кода (экономный режим, подходит для большей части рутины).
- **Claude Opus 4.7 Think (Medium/High)/ChatGPT 5.5 (xhigh/high)** — сложная архитектура, глубокий анализ, распутывание запутанной логики. Переключаться при упоминании слов "архитектура", "дизайн", "проблема".

## Session Logging

В начале каждой сессии, связанной с новой задачей, создавать файл `docs/sessions/YYYY-MM-DD-краткое-описание.md`. В начале файла указать цель сессии, в конце сессии дополнить файл кратким итогом: что сделано, какие решения приняты, что осталось на потом.

Если сессия продолжает предыдущую – дописывать в существующий файл.

## Memory Usage

**Перед началом сессии:**
- Всегда читать Cascade MEMORY (системные записи о проекте, доступных инструментах, статусе)
- Проверять релевантность memory к текущей задаче
- Использовать memory для контекста: tech stack, project boundaries, available skills/workflows

**В конце сессии:**
- Если задача изменила проект (новые файлы, изменённая архитектура, новые правила) — обновить memory через `create_memory` tool
- Сохранять только ключевые решения и паттерны, не временные данные
- Добавлять теги для будущего поиска (например, `project-context`, `rules`, `api-changes`)

### Session Skill Log

If a skill was invoked successfully in this session, prefer it for similar subsequent tasks without requiring explicit re-invocation. Log format (mental only, no file):

- Skill used → Task type → Result (success / partial / failed)
- Example: `diagnose` → "bug in recovery score calc" → success → prefer for future "bug", "fix", "broken" intents
