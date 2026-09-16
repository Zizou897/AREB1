import logging

import requests
from django.conf import settings
from django.core.mail import send_mail

logger = logging.getLogger(__name__)

TELEGRAM_API_TIMEOUT = 10


def notify_new_lead(message, source='Formulaire de contact'):
    """Notifie par email et/ou Telegram selon ce qui est configuré ;
    le message reste en base quoi qu'il arrive."""
    _notify_email(message, source)
    _notify_telegram(message, source)


def _notify_email(message, source):
    receiver = settings.CONTACT_RECEIVER_EMAIL
    if not receiver:
        return
    body = (
        f'Source : {source}\n'
        f'Nom : {message.full_name}\n'
        f'Email : {message.email}\n'
        f'Téléphone : {message.phone or "—"}\n\n'
        f'{message.message}'
    )
    try:
        send_mail(
            subject=f'[Portfolio] Nouveau message de {message.full_name}',
            message=body,
            from_email=settings.EMAIL_HOST_USER or 'portfolio@localhost',
            recipient_list=[receiver],
            fail_silently=False,
        )
    except Exception:
        logger.exception('Envoi email échoué (message #%s sauvegardé en base)', message.pk)


def _notify_telegram(message, source):
    token = settings.TELEGRAM_BOT_TOKEN
    chat_id = settings.TELEGRAM_CHAT_ID
    if not token or not chat_id:
        return
    text = (
        f'📩 Nouveau message — {source}\n\n'
        f'Nom : {message.full_name}\n'
        f'Email : {message.email}\n'
        f'Téléphone : {message.phone or "—"}\n\n'
        f'{message.message}'
    )
    try:
        response = requests.post(
            f'https://api.telegram.org/bot{token}/sendMessage',
            data={'chat_id': chat_id, 'text': text},
            timeout=TELEGRAM_API_TIMEOUT,
        )
        response.raise_for_status()
    except Exception:
        logger.exception('Envoi Telegram échoué (message #%s sauvegardé en base)', message.pk)
