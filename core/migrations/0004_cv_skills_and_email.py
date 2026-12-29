"""Compétences du CV (décembre 2026) et e-mail de contact affiché.

- Compétences `dev` : remplacées par celles du CV ; `detail` devient la famille
  (Back-end, Front-end…) au lieu d'un niveau que le CV ne mentionne pas.
- Compétences `video` : liste conservée, « Higgfield » corrigé en « Higgsfield ».
- SiteSettings.email : areb.dev10@gmail.com (CONTACT_RECEIVER_EMAIL n'est pas touché).

Idempotente : relancée, elle donne le même résultat sans doublon.
"""

from django.db import migrations

DEV_SKILLS = [
    ('Back-end', ['Python', 'Django', 'FastAPI', 'Node.js', 'API REST', 'Celery']),
    ('Front-end', ['HTML / CSS', 'JavaScript', 'HTMX', 'Alpine.js', 'Tailwind CSS', 'Bootstrap', 'React', 'Next.js']),
    ('Base de données', ['PostgreSQL', 'MySQL', 'Redis']),
    ('DevOps', ['VPS (LWS, Hostinger)', 'Nginx', 'Gunicorn / Uvicorn', 'Git / GitHub']),
    ('IA', ['Claude Code']),
]

CONTACT_EMAIL = 'areb.dev10@gmail.com'


def apply(apps, schema_editor):
    Skill = apps.get_model('core', 'Skill')
    SiteSettings = apps.get_model('core', 'SiteSettings')

    Skill.objects.filter(category='dev').delete()
    order = 0
    for family, names in DEV_SKILLS:
        for name in names:
            Skill.objects.create(name=name, category='dev', detail=family, order=order)
            order += 1

    Skill.objects.filter(category='video', name='Higgfield').update(name='Higgsfield')

    settings_obj, _ = SiteSettings.objects.get_or_create(pk=1, defaults={'email': CONTACT_EMAIL})
    if settings_obj.email != CONTACT_EMAIL:
        settings_obj.email = CONTACT_EMAIL
        settings_obj.save(update_fields=['email'])


class Migration(migrations.Migration):
    dependencies = [('core', '0003_sitesettings_showcase_video_1_and_more')]
    operations = [migrations.RunPython(apply, migrations.RunPython.noop)]
