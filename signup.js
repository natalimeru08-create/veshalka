(() => {
  'use strict';
  const form = document.querySelector('#signup-form');
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.form-status');
  const nameInput = form.querySelector('[name="name"]');
  const emailInput = form.querySelector('[name="email"]');
  const consent = form.querySelector('[name="personal-consent"]');
  // FormToMail's public routing key is designed for browser submissions.
  const submissionKey = 'UNegWJWrONuUAwel';
  let sending = false;
  button.disabled = false;
  nameInput.addEventListener('input', () => nameInput.setCustomValidity(''));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    nameInput.setCustomValidity(nameInput.value.trim().length < 2 ? 'Укажи имя, пожалуйста.' : '');
    if (!form.reportValidity() || !consent.checked) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const label = button.textContent;
    const body = {
      title: 'Новая заявка — Вешалка',
      body: {
        'ФИО': nameInput.value.trim(),
        'Электронная почта': emailInput.value.trim(),
        'Согласие на обработку персональных данных': true,
        'Дата согласия': new Date().toISOString(),
        'Условия согласия': 'https://natalimeru08-create.github.io/veshalka/consent.html',
        'Редакция согласия': '2026-12-21-mail',
        'Источник': 'https://natalimeru08-create.github.io/veshalka/'
      },
      honeypot: form.querySelector('[name="website"]')?.value || ''
    };
    sending = true;
    button.disabled = true;
    button.textContent = 'Отправляем…';
    form.setAttribute('aria-busy', 'true');
    [nameInput, emailInput, consent].forEach(input => {input.disabled = true;});
    status.textContent = '';
    try {
      const response = await fetch('https://api.formtomail.ru/send', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer ' + submissionKey},
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
        body: JSON.stringify(body)
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.statusCode !== 200) {
        throw new Error(response.status === 429 ? 'limit' : 'delivery');
      }
      form.reset();
      status.textContent = 'Спасибо! Заявка отправлена.';
    } catch (error) {
      status.textContent = error.message === 'limit'
        ? 'Сейчас слишком много заявок. Попробуй позже или напиши на nata08s@yandex.ru.'
        : 'Не получилось отправить заявку. Данные остались в форме — попробуй ещё раз или напиши на nata08s@yandex.ru.';
    } finally {
      clearTimeout(timeout);
      sending = false;
      button.disabled = false;
      button.textContent = label;
      [nameInput, emailInput, consent].forEach(input => {input.disabled = false;});
      form.removeAttribute('aria-busy');
    }
  });
})();
