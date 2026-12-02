<div align="center">

<a href="https://klavinws-star.github.io/ChoiceForm/"><img src="docs/assets/choiceform-cover.svg" width="640" alt="ChoiceForm - interactive forms for ChatGPT"></a>

# ChoiceForm

**Меньше текста. Больше выбора.**

Интерактивные формы для ChatGPT на основе MCP Apps.

[**Открыть демо →**](https://klavinws-star.github.io/ChoiceForm/) · [Конструктор](https://klavinws-star.github.io/ChoiceForm/builder.html) · [Установка](docs/installation.md) · [Интерфейс](public/form.html)

![ChoiceForm — интерфейс проекта](docs/assets/preview.png)

![Node.js](https://img.shields.io/badge/Node.js-20%2B-23232a?style=flat-square&logo=nodedotjs&logoColor=d4c4fa) ![MCP](https://img.shields.io/badge/MCP-Apps-23232a?style=flat-square) ![Prototype](https://img.shields.io/badge/Preview-v0.2.0-34303f?style=flat-square) [![Quality checks](https://github.com/klavinws-star/ChoiceForm/actions/workflows/quality.yml/badge.svg)](https://github.com/klavinws-star/ChoiceForm/actions/workflows/quality.yml)

</div>

---

## О проекте

ChoiceForm превращает уточняющие вопросы в структурированную форму. Выбирайте варианты, добавляйте свои идеи и отправляйте ответы одним действием.

## ChoiceForm Studio

[Конструктор анкет](https://klavinws-star.github.io/ChoiceForm/builder.html) — вопросы, варианты, обязательность, порядок, импорт и экспорт JSON, пять шаблонов, локальное автосохранение и библиотека до 40 анкет с поиском и дублированием, сворачивание и копирование вопросов.

![ChoiceForm Studio](docs/assets/builder.png)

![My forms library](docs/assets/studio-library.png)

## Interface preview / Dark, Light & Mobile

<div align="center">
<table><tr><td align="center"><b>Full form</b></td><td align="center"><b>Light theme</b></td><td align="center"><b>Mobile showcase</b></td></tr><tr><td><img src="docs/assets/form.png" width="280" alt="Full interactive form"></td><td><img src="docs/assets/light.png" width="280" alt="Light theme"></td><td><img src="docs/assets/mobile.png" width="195" alt="Mobile project page"></td></tr></table>
</div>

## Возможности

| Возможность | Описание |
| :--- | :--- |
| Одиночный выбор | Один ответ с помощью радиокнопок |
| Множественный выбор | Несколько подходящих вариантов |
| Свои детали | Комментарии и собственные варианты |
| Свободный ответ | Текстовое поле без готовых вариантов |
| Пропуск | Необязательные вопросы можно пропустить |
| Единая отправка | Все ответы собираются после подтверждения |

## Интерактивная демонстрация

[Попробовать ChoiceForm в браузере](https://klavinws-star.github.io/ChoiceForm/).

Веб-демо обрабатывает ответы локально и не отправляет их в ChatGPT.

## Быстрый запуск

Node.js 20 или новее, без внешних npm-зависимостей.

```bash
git clone https://github.com/klavinws-star/ChoiceForm.git
cd ChoiceForm
node server.js
```

Откройте http://localhost:8787. Для Windows также доступен START_WINDOWS.bat.

[Подробная инструкция по подключению](docs/installation.md).

## Документация

[Architecture / Engineering](docs/architecture.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md)

## Архитектура

- **server.js** — Streamable HTTP MCP-сервер.
- **public/form.html** — интерфейс MCP Apps.
- **docs/** — сайт проекта и живое демо.
- **tests/** — тесты валидации и HTTP API.

## Проверки

```bash
npm test
node tests/browser-check.mjs --showcase-only # Chrome + Node.js 22+
node tests/browser-check.mjs --builder-only --polish-only --no-screenshots
# При запущенном сервере:
node tests/http-check.mjs
```

Репозиторий содержит локальный экспериментальный прототип, а не исходники действующего облачного плагина. Локальные тесты и HTTP smoke test проходят; полный цикл отправки внутри ChatGPT требует отдельной проверки. Сервер не включает авторизацию.

---

<div align="center">

**ChoiceForm** · [Владислав Пантелеев](https://github.com/klavinws-star)

[Портфолио](https://vladpanteleev.ru/) · [Демо](https://klavinws-star.github.io/ChoiceForm/)

</div>
