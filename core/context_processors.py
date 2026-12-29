from django.conf import settings
from django.contrib.staticfiles import finders
from django.templatetags.static import static
from django.urls import translate_url

from .models import SiteSettings
from .translations import get_translation


CV_STATIC_PATH = 'docs/CV_Azeez_Ridwan_Eyinloye.pdf'


def cv_url():
    """URL du CV, ou '' si le PDF n'est pas dans static/ (évite une erreur du manifeste en production)."""
    return static(CV_STATIC_PATH) if finders.find(CV_STATIC_PATH) else ''


def site_info(request):
    current_lang = 'en' if request.LANGUAGE_CODE.startswith('en') else 'fr'
    other_lang = 'fr' if current_lang == 'en' else 'en'
    t = get_translation(current_lang)

    return {
        'site': SiteSettings.load(),
        'current_lang': current_lang,
        'other_lang': other_lang,
        't': t,
        'site_url': settings.SITE_URL,
        'canonical_url': f'{settings.SITE_URL}{request.path}',
        'lang_switch_url_fr': translate_url(request.path, 'fr'),
        'lang_switch_url_en': translate_url(request.path, 'en'),
        'cv_url': cv_url(),
    }
